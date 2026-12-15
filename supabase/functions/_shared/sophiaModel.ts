// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// Sophia's language model, behind one switch.
//
// Every Sophia server function calls `streamChat` and gets back a streaming
// response in the standard chat-completions format the app already reads
// ("data: {choices:[{delta:{content}}]}" lines). Today that's Google Gemini on
// the project's own GEMINI_API_KEY. To move Sophia to another model later,
// add it here and set the SOPHIA_PROVIDER secret; the app doesn't change.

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

/** Stream a reply from Sophia's current model. */
export async function streamChat(messages: ChatMessage[]): Promise<Response> {
  const provider = Deno.env.get("SOPHIA_PROVIDER") ?? "gemini";
  switch (provider) {
    case "gemini":
      return geminiStream(messages);
    // case "claude": added when Sophia moves to Claude
    default:
      throw new ModelError(500, `Unknown SOPHIA_PROVIDER: ${provider}`);
  }
}

// ---- Structured answers (not streamed) ----

/**
 * Ask Sophia's model for a JSON answer that fits `schema`.
 * Used for generated discoveries; deeper thinking than chat ("medium").
 */
export async function generateJson(messages: ChatMessage[], schema: Record<string, unknown>, name = "answer", opts: { reasoning?: string } = {}): Promise<{ data: unknown; model: string }> {
  const provider = Deno.env.get("SOPHIA_PROVIDER") ?? "gemini";
  if (provider !== "gemini") throw new ModelError(500, `generateJson: unknown SOPHIA_PROVIDER ${provider}`);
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
