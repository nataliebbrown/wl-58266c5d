// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-group: "Bring this to your group". For each step of a Behind the Text teaching, three
// discussion questions a small group could talk through (one about what the passage says, one about
// what it shows of God, one about life), plus a short note for the person leading.
//
// POST { book, chapter, start, end }   -> { steps: { [stepId]: { questions: string[3], leader: string } } }
//
// Reads Sophia's own saved teaching (never words from the request). Written once per teaching and
// shared (table teaching_group).

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { generateJson, ModelError } from "../_shared/sophiaModel.ts";

const VERSION = "g1";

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


/** The steps the app shows, with their words */
function stepTexts(t): { id: string; text: string }[] {
  const out = [{ id: "intro", text: [t.intro, ...(t.context?.parts?.map(p => p.text) ?? t.context?.paragraphs ?? [])].filter(Boolean).join("\n") }];
  for (const s of t.stops ?? []) out.push({ id: s.id, text: [`Verses ${s.from}-${s.to}: ${s.title}`, ...(s.paragraphs ?? [])].join("\n") });
  if (t.thread) out.push({ id: "thread", text: [t.thread.sub, ...(t.thread.rows ?? []).map(r => `${r.to}: ${r.note}`)].filter(Boolean).join("\n") });
  if (t.god?.paragraphs?.length) out.push({ id: "god", text: t.god.paragraphs.join("\n") });
  return out.filter(s => s.text.trim());
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    steps: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          id: { type: "string", description: "The step's id exactly as given" },
          questions: { type: "array", items: { type: "string" }, description: "Exactly 3 open questions: what the passage says, what it shows about God, how it meets our lives" },
          leader: { type: "string", description: "One sentence for whoever leads: what to listen for, or where the conversation may go" },
        },
        required: ["id", "questions", "leader"],
      },
    },
  },
  required: ["steps"],
};

const RULES = `You write small-group discussion questions for a Bible study, one set for each part of a short teaching.
For each part: exactly three open questions (never yes/no), in this order: one about what the passage actually says (observation), one about what it shows about God, and one about how it meets our lives. Keep each under 25 words, warm and plain, grounded in that part's verses and teaching. Questions should work for a mixed group, including people new to faith.
Add one sentence for the leader: what to listen for, or a likely tangent to steer gently.
No answers, no markdown. Use each part's id exactly.`;

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 80000) ?? (await guard(req, "sophia-group", LIMITS.content));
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
    const parts = stepTexts(row.data);
    const key = `${VERSION}:${row.key}:${await sha(JSON.stringify(parts))}`;
    const saved = await fetch(`${base()}/rest/v1/teaching_group?key=eq.${encodeURIComponent(key)}&select=data`, { headers: admin() });
    const rows = saved.ok ? await saved.json() : [];
    if (rows[0]?.data) return json({ steps: rows[0].data, cached: true });

    const { data, model } = await generateJson(
      [
        { role: "system", content: RULES },
        { role: "user", content: `The teaching on ${book} ${chapter}:${start}-${end}, part by part:\n\n${parts.map(p => `[${p.id}]\n${p.text}`).join("\n\n")}` },
      ],
      SCHEMA,
      "group",
      { reasoning: "low" }
    );
    const ids = new Set(parts.map(p => p.id));
    const steps = {};
    for (const s of data?.steps ?? []) {
      const id = String(s.id ?? "");
      const questions = (Array.isArray(s.questions) ? s.questions : []).map(q => String(q).trim().slice(0, 300)).filter(Boolean).slice(0, 3);
      if (ids.has(id) && questions.length === 3) steps[id] = { questions, leader: String(s.leader ?? "").trim().slice(0, 300) };
    }
    if (!Object.keys(steps).length) return json({ error: "Couldn't write the questions. Please try again." }, 502);

    const ins = await fetch(`${base()}/rest/v1/teaching_group`, {
      method: "POST",
      headers: { ...admin(), "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ key, data: steps, model }),
    });
    if (!ins.ok) console.error("Couldn't save the questions:", ins.status, (await ins.text()).slice(0, 200));
    return json({ steps, cached: false });
  } catch (e) {
    console.error("Group error:", e);
    const status = e instanceof ModelError ? (e.status === 429 ? 429 : 502) : 500;
    return json({ error: status === 429 ? "Sophia is busy right now. Please try again in a moment." : "Something went wrong. Please try again." }, status);
  }
});
