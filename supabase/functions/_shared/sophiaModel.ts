// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// Sophia's language model, behind one switch.
//
// Every Sophia server function calls `streamChat` (chat, streamed) or
// `generateJson` (structured answers). Chat streams back in the chat-completions
// format the app already reads ("data: {choices:[{delta:{content}}]}" lines).
//
// Providers:
//   - Claude (Anthropic), the default whenever ANTHROPIC_API_KEY is set:
//       Claude Sonnet 5.5 for chat and for writing (teachings, discoveries, scholars),
//       Claude Haiku 5.5 for quick background jobs (constellation tagging, reviews).
//   - Gemini (Google), on GEMINI_API_KEY: the fallback when Claude is busy or down,
//     or the main provider if SOPHIA_PROVIDER=gemini.
// The app doesn't change when the provider does.

import Anthropic from "npm:@anthropic-ai/sdk@1.22.0";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export class ModelError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Gemini models to try, in order (the first one the key can use wins). Override with SOPHIA_MODEL. */
const GEMINI_MODELS = ["gemini-3-flash-preview", "gemini-2.5-flash"];
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
/** How long Gemini thinks before answering. Chat feels slow above "low". Override with SOPHIA_REASONING. */
const DEFAULT_REASONING = "low";

async function geminiStream(messages: ChatMessage[]): Promise<Response> {
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) throw new ModelError(500, "GEMINI_API_KEY is not configured");
  const preferred = Deno.env.get("SOPHIA_MODEL");
  const models = preferred ? [preferred, ...GEMINI_MODELS.filter(m => m !== preferred)] : GEMINI_MODELS;

  const reasoning = Deno.env.get("SOPHIA_REASONING") ?? DEFAULT_REASONING;
  const call = (model: string, withReasoning: boolean) =>
    fetch(GEMINI_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, stream: true, ...(withReasoning ? { reasoning_effort: reasoning } : {}) }),
    });

  let last: Response | null = null;
  for (const model of models) {
    let res = await call(model, true);
    // A model that doesn't take the thinking setting: ask again without it
    if (res.status === 400) {
      const body = await res.text();
      if (/reasoning|thinking/i.test(body)) {
        console.warn(`Gemini model ${model} rejected reasoning_effort; retrying without it`);
        res = await call(model, false);
      } else {
        console.error("Gemini error:", 400, body.slice(0, 500));
        throw new ModelError(400, body);
      }
    }
    // A model this key can't use: try the next one
    if (res.status === 404) {
      console.warn(`Gemini model ${model} unavailable, trying the next`);
      last = res;
      continue;
    }
    if (!res.ok) {
      const text = await res.text();
      console.error("Gemini error:", res.status, text.slice(0, 500));
      throw new ModelError(res.status, text);
    }
    console.log(`Sophia streaming from ${model}`);
    return res;
  }
  throw new ModelError(last?.status ?? 500, "No configured Gemini model is available to this key");
}

// ---- Claude ----

const CLAUDE_MAIN = "claude-sonnet-5-5";
const CLAUDE_FAST = "claude-haiku-5-5";

const provider = () => Deno.env.get("SOPHIA_PROVIDER") ?? (Deno.env.get("ANTHROPIC_API_KEY") ? "claude" : "gemini");
const canFallBack = () => !!Deno.env.get("GEMINI_API_KEY");

let anthropic: Anthropic | null = null;
function claude() {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) throw new ModelError(500, "ANTHROPIC_API_KEY is not configured");
  anthropic ??= new Anthropic({ apiKey });
  return anthropic;
}

/** Claude takes the system prompt on its own, and turns alternating between user and assistant */
function forClaude(messages: ChatMessage[]) {
  const system = messages.filter(m => m.role === "system").map(m => m.content).join("\n\n");
  const turns: { role: "user" | "assistant"; content: string }[] = [];
  for (const m of messages) {
    if (m.role === "system" || !m.content?.trim()) continue;
    const last = turns[turns.length - 1];
    if (last && last.role === m.role) last.content += `\n\n${m.content}`;
    else turns.push({ role: m.role, content: m.content });
  }
  if (!turns.length || turns[0].role !== "user") turns.unshift({ role: "user", content: "(The conversation begins.)" });
  // Prompt caching: the fixed instructions are the same on every request, so they're cached (much cheaper to re-read)
  const cachedSystem = system ? [{ type: "text", text: system, cache_control: { type: "ephemeral" } }] : undefined;
  return { system: cachedSystem, systemText: system, turns };
}

/** In a conversation, cache everything up to the newest message too, so each reply re-reads the earlier ones cheaply */
function withHistoryCache(turns: { role: "user" | "assistant"; content: string }[]) {
  if (turns.length < 3) return turns;
  return turns.map((t, i) => (i === turns.length - 1 ? { role: t.role, content: [{ type: "text", text: t.content, cache_control: { type: "ephemeral" } }] } : t));
}

/** Busy, overloaded, or briefly unavailable: worth trying the other provider */
const isTransient = (e: unknown) => {
  const status = (e as { status?: number })?.status ?? 0;
  return status === 429 || status === 529 || status >= 500 || (e as Error)?.name === "APIConnectionError";
};
const asModelError = (e: unknown) => (e instanceof ModelError ? e : new ModelError((e as { status?: number })?.status ?? 500, (e as Error)?.message ?? "Model error"));

/** Structured outputs need every object closed to extra keys */
function strict(schema) {
  if (!schema || typeof schema !== "object") return schema;
  if (Array.isArray(schema)) return schema.map(strict);
  const out = { ...schema };
  if (out.type === "object") out.additionalProperties = false;
  if (out.properties) out.properties = Object.fromEntries(Object.entries(out.properties).map(([k, v]) => [k, strict(v)]));
  if (out.items) out.items = strict(out.items);
  return out;
}

const encoder = new TextEncoder();
const sse = (obj: unknown) => encoder.encode(`data: ${JSON.stringify(obj)}\n\n`);

/** Claude's reply, re-sent as the chat-completions stream the app reads */
async function claudeStream(messages: ChatMessage[]): Promise<Response> {
  const { system, turns } = forClaude(messages);
  const stream = claude().messages.stream({
    model: CLAUDE_MAIN,
    max_tokens: 4096,
    system,
    messages: withHistoryCache(turns),
    // Conversation should feel quick
    output_config: { effort: "low" },
  });
  // Wait for the reply to start, so a busy or failed request can fall back before anything is sent
  const iter = stream[Symbol.asyncIterator]();
  const first = await iter.next();
  console.log(`Sophia streaming from ${CLAUDE_MAIN}`);
  const body = new ReadableStream({
    async start(controller) {
      try {
        let step = first;
        while (!step.done) {
          const event = step.value;
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(sse({ choices: [{ delta: { content: event.delta.text } }] }));
          }
          step = await iter.next();
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      } catch (e) {
        console.error("Claude stream error:", e);
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/event-stream" } });
}

/** Stream a reply from Sophia's current model (Claude, falling back to Gemini when it's busy). */
export async function streamChat(messages: ChatMessage[]): Promise<Response> {
  const p = provider();
  if (p === "gemini") return geminiStream(messages);
  if (p !== "claude") throw new ModelError(500, `Unknown SOPHIA_PROVIDER: ${p}`);
  try {
    return await claudeStream(messages);
  } catch (e) {
    if (isTransient(e) && canFallBack()) {
      console.warn("Claude unavailable for chat; falling back to Gemini:", (e as Error)?.message);
      return geminiStream(messages);
    }
    throw asModelError(e);
  }
}

// ---- Structured answers (not streamed) ----

/**
 * Ask Sophia's model for a JSON answer that fits `schema`.
 * Used for generated discoveries; deeper thinking than chat ("medium").
 */
export async function generateJson(
  messages: ChatMessage[],
  schema: Record<string, unknown>,
  name = "answer",
  opts: { reasoning?: string; fast?: boolean } = {}
): Promise<{ data: unknown; model: string }> {
  const p = provider();
  if (p === "claude") {
    try {
      return await claudeJson(messages, schema, opts);
    } catch (e) {
      if (isTransient(e) && canFallBack()) {
        console.warn("Claude unavailable; falling back to Gemini:", (e as Error)?.message);
        return geminiJson(messages, schema, name, opts);
      }
      throw asModelError(e);
    }
  }
  if (p !== "gemini") throw new ModelError(500, `generateJson: unknown SOPHIA_PROVIDER ${p}`);
  return geminiJson(messages, schema, name, opts);
}

/** A structured answer from Claude: Sonnet for writing, Haiku for quick jobs */
async function claudeJson(messages: ChatMessage[], schema: Record<string, unknown>, opts: { reasoning?: string; fast?: boolean }) {
  const { system, systemText, turns } = forClaude(messages);
  const model = opts.fast ? CLAUDE_FAST : CLAUDE_MAIN;
  const effort = opts.reasoning === "medium" || opts.reasoning === "high" ? opts.reasoning : "low";
  const read = (res) => {
    if (res.stop_reason === "refusal") throw new ModelError(422, "The model declined this request");
    if (res.stop_reason === "max_tokens") throw new ModelError(502, "The answer was cut off");
    return res.content.filter(b => b.type === "text").map(b => b.text).join("");
  };
  try {
    const res = await claude().messages.create({
      model,
      max_tokens: 16000,
      system,
      messages: turns,
      output_config: { effort, format: { type: "json_schema", schema: strict(schema) } },
    });
    console.log(`claude ${model} usage`, JSON.stringify(res.usage));
    return { data: JSON.parse(read(res)), model, usage: res.usage };
  } catch (e) {
    // A format too large for structured outputs (the teaching's): ask for the same JSON as plain text.
    // Every function checks what comes back (real verses, exact phrases), so nothing is loosened.
    if (!(e instanceof Anthropic.BadRequestError) || !/grammar is too large|too complex|schema/i.test(e.message)) throw e;
    const res = await claude().messages.create({
      model,
      max_tokens: 16000,
      system: `${systemText}\n\nReply with ONLY one JSON object (no prose, no code fence) that matches this JSON Schema exactly, with every required field:\n${JSON.stringify(schema)}`,
      messages: turns,
      output_config: { effort },
    });
    const text = read(res).trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    return { data: JSON.parse(text.slice(start, end + 1)), model };
  }
}

async function geminiJson(messages: ChatMessage[], schema: Record<string, unknown>, name: string, opts: { reasoning?: string }): Promise<{ data: unknown; model: string }> {
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) throw new ModelError(500, "GEMINI_API_KEY is not configured");
  const preferred = Deno.env.get("SOPHIA_MODEL");
  const models = preferred ? [preferred, ...GEMINI_MODELS.filter(m => m !== preferred)] : GEMINI_MODELS;

  for (const model of models) {
    const res = await fetch(GEMINI_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        reasoning_effort: opts.reasoning ?? Deno.env.get("SOPHIA_DISCOVERY_REASONING") ?? "medium",
        response_format: { type: "json_schema", json_schema: { name, schema } },
      }),
    });
    if (res.status === 404) continue;
    const text = await res.text();
    if (!res.ok) {
      console.error("Gemini error:", res.status, text.slice(0, 500));
      throw new ModelError(res.status, text);
    }
    const content = JSON.parse(text)?.choices?.[0]?.message?.content ?? "";
    // Some models wrap JSON in a code fence
    const json = content.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    return { data: JSON.parse(json), model };
  }
  throw new ModelError(404, "No configured Gemini model is available to this key");
}
