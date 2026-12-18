// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// Sophia's language model, behind one switch.
//
// Every Sophia server function calls `streamChat` (chat, streamed) or
// `generateJson` (structured answers). Chat streams back in the chat-completions
// format the app already reads ("data: {choices:[{delta:{content}}]}" lines).
//
// Sophia uses Claude (Anthropic) only, on ANTHROPIC_API_KEY:
//   Claude Sonnet 5.5 for chat and for writing (teachings, discoveries, scholars),
//   Claude Haiku 5.5 for quick background jobs (constellation tagging, reviews).
// Nothing is sent to any other AI provider. If Claude is busy or down, the caller
// gets a ModelError with status 429 and shows a friendly "try again in a moment".

import Anthropic from "npm:@anthropic-ai/sdk@1.22.0";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export class ModelError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// ---- Claude ----

const CLAUDE_MAIN = "claude-sonnet-5-5";
const CLAUDE_FAST = "claude-haiku-5-5";


let anthropic: Anthropic | null = null;
function claude() {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) throw new ModelError(500, "ANTHROPIC_API_KEY is not configured");
  anthropic ??= new Anthropic({ apiKey });
  return anthropic;
}

/** Claude takes the system prompt on its own, and turns alternating between user and assistant */
function forClaude(messages: ChatMessage[]) {
  const system = messages.filter(m => m.role === "system").map(m => m.content).join("\n\n")
    // Everything Sophia writes is in American English
    + "\n\nWrite in American English: US spelling (color, center, honor, practice as a verb), US punctuation and US terms.";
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

/** Busy, overloaded, or briefly unavailable: the person is asked to try again in a moment */
const isTransient = (e: unknown) => {
  const status = (e as { status?: number })?.status ?? 0;
  return status === 429 || status === 529 || status >= 500 || (e as Error)?.name === "APIConnectionError";
};
const asModelError = (e: unknown) =>
  e instanceof ModelError
    ? e
    : isTransient(e)
      ? new ModelError(429, (e as Error)?.message ?? "Claude is busy")
      : new ModelError((e as { status?: number })?.status ?? 500, (e as Error)?.message ?? "Model error");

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
  // Wait for the reply to start, so a busy or failed request becomes a clear error before anything is sent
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

/** Stream a reply from Sophia's model (Claude). */
export async function streamChat(messages: ChatMessage[]): Promise<Response> {
  try {
    return await claudeStream(messages);
  } catch (e) {
    if (isTransient(e)) console.warn("Claude unavailable for chat:", (e as Error)?.message);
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
  try {
    return await claudeJson(messages, schema, opts);
  } catch (e) {
    if (isTransient(e)) console.warn("Claude unavailable:", (e as Error)?.message);
    throw asModelError(e);
  }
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
