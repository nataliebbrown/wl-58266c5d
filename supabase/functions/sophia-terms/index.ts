// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-terms: plain words for Behind the Text. For someone new to the Bible (or exploring faith),
// the terms in a teaching they might not know ("covenant", "Pharisee", "atonement"), each with a
// one-sentence plain meaning, shown where the word appears.
//
// POST { book, chapter, start, end }   -> { terms: [{ term, meaning }] }
//
// Reads Sophia's own saved teaching (never words from the request), so it can only explain its own
// checked teachings. Written once per teaching and shared (table teaching_terms).

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { generateJson, ModelError } from "../_shared/sophiaModel.ts";

const VERSION = "w1";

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

/** All the words of the teaching a reader sees */
function teachingText(t): string {
  const parts = [
    t.title,
    t.intro,
    ...(t.context?.parts?.map(p => p.text) ?? t.context?.paragraphs ?? []),
    ...(t.stops ?? []).flatMap(s => [s.title, ...(s.paragraphs ?? [])]),
    t.thread?.sub,
    ...(t.thread?.rows ?? []).map(r => r.note),
    t.thread?.end?.finale,
    ...(t.god?.paragraphs ?? []),
  ];
  return parts.filter(Boolean).join("\n\n");
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    terms: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          term: { type: "string", description: "The word or short phrase exactly as it appears in the text" },
          meaning: { type: "string", description: "One plain sentence, under 25 words, as you'd explain it to a curious friend new to the Bible" },
        },
        required: ["term", "meaning"],
      },
    },
  },
  required: ["terms"],
};

const RULES = `You help someone who is new to the Bible, or exploring faith, read a short Bible teaching.
Pick the words and phrases in the text they may not know: church and Bible vocabulary (covenant, righteousness, grace, atonement, Gentile, Pharisee, Sabbath, prophet, the Law), names of groups, places or offices that need context, and Hebrew or Greek words. Skip everyday words and names explained in the text itself.
For each, give one plain sentence: what it means here, without jargon, without assuming belief. Be accurate and neutral where traditions differ.
Use each term exactly as it appears in the text. At most 20, the most helpful first.`;

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 80000) ?? (await guard(req, "sophia-terms", LIMITS.content));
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
    const saved = await fetch(`${base()}/rest/v1/teaching_terms?key=eq.${encodeURIComponent(key)}&select=data`, { headers: admin() });
    const rows = saved.ok ? await saved.json() : [];
    if (rows[0]?.data) return json({ terms: rows[0].data, cached: true });

    const { data, model } = await generateJson(
      [
        { role: "system", content: RULES },
        { role: "user", content: `The teaching (on ${book} ${chapter}:${start}-${end}):\n\n${text}` },
      ],
      SCHEMA,
      "terms",
      { reasoning: "low" }
    );
    const lower = text.toLowerCase();
    const seen = new Set<string>();
    const terms = (data?.terms ?? [])
      .map(x => ({ term: String(x.term ?? "").trim().slice(0, 60), meaning: String(x.meaning ?? "").trim().slice(0, 300) }))
      // Only words that are really there, once each
      .filter(x => x.term && x.meaning && lower.includes(x.term.toLowerCase()) && !seen.has(x.term.toLowerCase()) && seen.add(x.term.toLowerCase()))
      .slice(0, 20);

    const ins = await fetch(`${base()}/rest/v1/teaching_terms`, {
      method: "POST",
      headers: { ...admin(), "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ key, data: terms, model }),
    });
    if (!ins.ok) console.error("Couldn't save the terms:", ins.status, (await ins.text()).slice(0, 200));
    return json({ terms, cached: false });
  } catch (e) {
    console.error("Terms error:", e);
    const status = e instanceof ModelError ? (e.status === 429 ? 429 : 502) : 500;
    return json({ error: status === 429 ? "Sophia is busy right now. Please try again in a moment." : "Something went wrong. Please try again." }, status);
  }
});
