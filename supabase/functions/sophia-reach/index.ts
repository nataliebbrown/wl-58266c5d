// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-reach: in the Threads tool, how a verse (or chapter) connects to the passages readers link
// to it most. Sophia reads the verse and each linked passage (BSB) and writes a short overview of the
// thread they form, a note on each link (what the two passages share and what the link shows), and one
// line on what it shows about God. Grounded only in the texts given: where a link is loose, she says so.
//
// POST { book, chapter, verse?, links: [{ fromVerse, book, chapter, verse, endVerse? }] }   (up to 10)
//   -> { reach: { overview, aboutGod, links: [{ label, note }] } }
//
// Written once per verse and set of links, then shared (table thread_reaches).

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { generateJson, ModelError } from "../_shared/sophiaModel.ts";
import { bookInfo, chapterVerses } from "../_shared/bible.ts";

const VERSION = "r1";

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
const one = (b: string) => (b === "Psalms" ? "Psalm" : b);
const label = (r) => `${one(r.book)} ${r.chapter}:${r.verse}${r.endVerse && r.endVerse !== r.verse ? `–${r.endVerse}` : ""}`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    overview: { type: "string", description: "2 to 4 sentences: the thread these connections form together, starting from the verse itself." },
    links: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string", description: "The linked passage's label exactly as given" },
          note: { type: "string", description: "1 to 3 sentences: what the two passages share (a word, an image, a promise, a quotation) and what the connection shows." },
        },
        required: ["label", "note"],
      },
    },
    aboutGod: { type: "string", description: "One sentence: what these connections together show about God." },
  },
  required: ["overview", "links", "aboutGod"],
};

const RULES = `You are Sophia, a warm and careful Bible teacher. Explain how one passage connects to the passages readers most often link to it, like a good study Bible's cross-reference notes, but readable.

- Ground every statement in the texts given. Name what the passages actually share: a quotation, a key word, an image, a promise and its fulfillment, the same person or event, or a theme.
- When the New Testament quotes or alludes to the Old, say so. When a link is only thematic or loose, say that honestly rather than inventing a connection.
- Do not invent facts, quotations, original-language claims or what any scholar said.
- Plain, warm, clear sentences. Quote only a few words at a time. No markdown, no lists, no parentheses with references.
- Write a note for every link, in the order given, using its label exactly.`;

async function verseText(r) {
  const verses = await chapterVerses(r.book, r.chapter);
  const end = r.endVerse && r.endVerse >= r.verse ? r.endVerse : r.verse;
  return verses.filter(v => v.n >= r.verse && v.n <= end).map(v => v.text).join(" ");
}

async function sha(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
}

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 80000) ?? (await guard(req, "sophia-reach", LIMITS.content));
  if (refused) return refused;
  try {
    const body = await req.json();
    const info = bookInfo(String(body.book ?? ""));
    const chapter = Number(body.chapter);
    const verse = body.verse ? Number(body.verse) : null;
    if (!info || !Number.isInteger(chapter) || chapter < 1 || chapter > info.chapters || (verse !== null && !Number.isInteger(verse))) return json({ error: "That passage wasn't found." }, 400);
    const here = await chapterVerses(info.name, chapter);
    if (!here.length || (verse && !here.some(v => v.n === verse))) return json({ error: "That passage wasn't found." }, 400);

    // Only real passages, at most ten
    const links = [];
    for (const l of (Array.isArray(body.links) ? body.links : []).slice(0, 10)) {
      const b = bookInfo(String(l.book ?? ""));
      if (!b || !Number.isInteger(l.chapter) || !Number.isInteger(l.verse)) continue;
      const r = { book: b.name, chapter: l.chapter, verse: l.verse, endVerse: Number.isInteger(l.endVerse) && l.endVerse > l.verse && l.endVerse - l.verse <= 8 ? l.endVerse : undefined, fromVerse: Number.isInteger(l.fromVerse) ? l.fromVerse : verse };
      const text = await verseText(r);
      if (!text) continue;
      links.push({ ...r, label: label(r), text });
    }
    if (!links.length) return json({ error: "There are no links to explain." }, 400);

    const scope = verse ? `${one(info.name)} ${chapter}:${verse}` : `${one(info.name)} ${chapter}`;
    const key = `${VERSION}:${scope}:${await sha(links.map(l => `${l.fromVerse}>${l.label}`).join("|"))}`;
    const saved = await fetch(`${base()}/rest/v1/thread_reaches?key=eq.${encodeURIComponent(key)}&select=data`, { headers: admin() });
    const rows = saved.ok ? await saved.json() : [];
    if (rows[0]?.data) return json({ reach: rows[0].data, cached: true });

    const source = verse
      ? `${scope}: ${here.find(v => v.n === verse).text}`
      : [...new Set(links.map(l => l.fromVerse))].filter(Boolean).map(n => `${one(info.name)} ${chapter}:${n}: ${here.find(v => v.n === n)?.text ?? ""}`).join("\n");
    const linked = links.map(l => `- ${l.label}${!verse && l.fromVerse ? ` (linked from verse ${l.fromVerse})` : ""}: ${l.text}`).join("\n");

    const { data, model } = await generateJson(
      [
        { role: "system", content: RULES },
        { role: "user", content: `The passage: ${scope} (BSB)\n${source}\n\nThe passages readers link to it most (BSB):\n${linked}\n\nExplain how they connect.` },
      ],
      SCHEMA,
      "reach",
      { reasoning: "low" }
    );
    const byLabel = new Map((data?.links ?? []).map(l => [String(l.label).trim(), String(l.note ?? "").trim()]));
    const reach = {
      overview: String(data?.overview ?? "").trim(),
      aboutGod: String(data?.aboutGod ?? "").trim(),
      links: links.map((l, i) => ({ label: l.label, note: byLabel.get(l.label) ?? String(data?.links?.[i]?.note ?? "").trim() })).filter(l => l.note),
    };
    if (!reach.overview) return json({ error: "Couldn't explain these links. Please try again." }, 502);

    const ins = await fetch(`${base()}/rest/v1/thread_reaches`, {
      method: "POST",
      headers: { ...admin(), "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ key, data: reach, model }),
    });
    if (!ins.ok) console.error("Couldn't save the reach:", ins.status, (await ins.text()).slice(0, 300));
    return json({ reach, cached: false });
  } catch (e) {
    console.error("Reach error:", e);
    const status = e instanceof ModelError ? (e.status === 429 ? 429 : 502) : 500;
    return json({ error: status === 429 ? "Sophia is busy right now. Please try again in a moment." : "Something went wrong. Please try again." }, status);
  }
});
