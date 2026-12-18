// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-outline: "Teach this". From a Behind the Text teaching, an outline for a sermon or a lesson:
// the big idea, three to five points (each with its verses), what the passage shows about God, how it
// meets life, and a question to close on. For pastors, group leaders and those preparing for ministry.
//
// POST { book, chapter, start, end }   -> { outline: { bigIdea, points: [{ heading, from, to, note }], aboutGod, application, closing } }
//
// Reads Sophia's own saved teaching (never words from the request). Written once per teaching and
// shared (table teaching_outline).

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { generateJson, ModelError } from "../_shared/sophiaModel.ts";

const VERSION = "o1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const base = () => Deno.env.get("SUPABASE_URL");
const admin = () => {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  return { apikey: key, Authorization: `Bearer ${key}` };
};

async function loadTeaching(book: string, chapter: number, start: number, end: number) {
  const suffix = `:BSB:${book}:${chapter}:${start}-${end}`;
  const res = await fetch(`${base()}/rest/v1/teachings?key=like.*${encodeURIComponent(suffix)}&select=key,data,created_at&order=created_at.desc&limit=1`, { headers: admin() });
  const rows = res.ok ? await res.json() : [];
  return rows[0] ?? null;
}

async function sha(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
}



function teachingText(t): string {
  return [
    t.title,
    t.intro,
    ...(t.context?.parts?.map(p => p.text) ?? t.context?.paragraphs ?? []),
    ...(t.stops ?? []).map(s => `Verses ${s.verses?.[0] ?? ""}-${s.verses?.[1] ?? ""}: ${s.title}\n${(s.paragraphs ?? []).join("\n")}`),
    t.thread?.sub,
    ...(t.god?.paragraphs ?? []),
  ].filter(Boolean).join("\n\n");
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    bigIdea: { type: "string", description: "One sentence: the passage's main point, as a teacher would state it" },
    points: {
      type: "array",
      description: "3 to 5 points that walk through the passage in order",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          heading: { type: "string", description: "A short, memorable heading" },
          from: { type: "integer" },
          to: { type: "integer" },
          note: { type: "string", description: "1 to 2 sentences: what to explain here, grounded in the teaching" },
        },
        required: ["heading", "from", "to", "note"],
      },
    },
    aboutGod: { type: "string", description: "One or two sentences: what the passage shows about God" },
    application: { type: "string", description: "One or two sentences: how it meets the listeners' lives" },
    closing: { type: "string", description: "A question to close on" },
  },
  required: ["bigIdea", "points", "aboutGod", "application", "closing"],
};

const RULES = `You help a pastor or group leader prepare to teach a passage, from a short teaching that has already been checked.
Write an outline they can teach from: the big idea, 3 to 5 points in the passage's order (each with the verse range it covers), what it shows about God, application, and a closing question.
Stay inside the teaching's content and the passage: do not add facts, quotations, scholars or illustrations it does not contain. Plain, clear, warm. No markdown.`;

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 80000) ?? (await guard(req, "sophia-outline", LIMITS.content));
  if (refused) return refused;
  try {
    const body = await req.json();
    const book = String(body.book ?? "");
    const chapter = Number(body.chapter);
    const start = Number(body.start);
    const end = Number(body.end);
    if (!book || ![chapter, start, end].every(Number.isInteger)) return json({ error: "That teaching wasn't found." }, 400);
    const row = await loadTeaching(book, chapter, start, end);
    if (!row) return json({ error: "That teaching hasn't been written yet." }, 404);
    const text = teachingText(row.data);
    const key = `${VERSION}:${row.key}:${await sha(text)}`;
    const saved = await fetch(`${base()}/rest/v1/teaching_outline?key=eq.${encodeURIComponent(key)}&select=data`, { headers: admin() });
    const rows = saved.ok ? await saved.json() : [];
    if (rows[0]?.data) return json({ outline: rows[0].data, cached: true });

    const { data, model } = await generateJson(
      [
        { role: "system", content: RULES },
        { role: "user", content: `The passage: ${book} ${chapter}:${start}-${end}\n\nThe teaching:\n${text}` },
      ],
      SCHEMA,
      "outline",
      { reasoning: "medium" }
    );
    const str = (v, n = 400) => String(v ?? "").trim().slice(0, n);
    const points = (data?.points ?? [])
      .map(p => ({ heading: str(p.heading, 100), from: Number(p.from), to: Number(p.to), note: str(p.note) }))
      .filter(p => p.heading && Number.isInteger(p.from) && Number.isInteger(p.to) && p.from >= start && p.to <= end && p.from <= p.to)
      .slice(0, 5);
    const outline = { bigIdea: str(data?.bigIdea), points, aboutGod: str(data?.aboutGod), application: str(data?.application), closing: str(data?.closing, 300) };
    if (!outline.bigIdea || points.length < 2) return json({ error: "Couldn't write the outline. Please try again." }, 502);

    const ins = await fetch(`${base()}/rest/v1/teaching_outline`, {
      method: "POST",
      headers: { ...admin(), "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ key, data: outline, model }),
    });
    if (!ins.ok) console.error("Couldn't save the outline:", ins.status, (await ins.text()).slice(0, 200));
    return json({ outline, cached: false });
  } catch (e) {
    console.error("Outline error:", e);
    const status = e instanceof ModelError ? (e.status === 429 ? 429 : 502) : 500;
    return json({ error: status === 429 ? "Sophia is busy right now. Please try again in a moment." : "Something went wrong. Please try again." }, status);
  }
});
