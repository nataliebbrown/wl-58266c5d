// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-thread: someone asks Sophia to trace an image or idea through the Bible ("water",
// "the temple"). She returns a short thread of passages in Bible order, each with a note, and
// what the thread shows about God. If it isn't a genuine thread in Scripture, she says so
// instead of forcing one.
//
// POST { topic } -> { thread: { title, summary, aboutGod, points: [{ book, chapter, verse, endVerse?, note }] } }
//                 | { notFound: string }
//
// Every stop is checked here: the book, chapter and verse must exist (BSB); stops that don't are
// dropped, and a thread with fewer than three real stops is not returned. Nothing is stored.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { generateJson, ModelError } from "../_shared/sophiaModel.ts";
import { BOOKS, bookInfo, chapterVerses } from "../_shared/bible.ts";

const VERSION = "th1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const POINT = {
  type: "object",
  additionalProperties: false,
  properties: {
    book: { type: "string", description: "Full book name, e.g. Genesis, 1 Kings, Psalms, John, Revelation" },
    chapter: { type: "integer" },
    verse: { type: "integer" },
    endVerse: { type: "integer", description: "Last verse when the stop is a short range in the same chapter; 0 when it's one verse" },
    note: { type: "string", description: "One or two plain sentences: what happens here, and how this stop carries the thread. No quotations longer than a few words." },
  },
  required: ["book", "chapter", "verse", "endVerse", "note"],
};

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    genuine: { type: "boolean", description: "True only if Scripture itself develops this image or idea across several books. False if it would have to be forced." },
    reason: { type: "string", description: "When not genuine: one kind sentence on why, and a nearby thread that is real if there is one. Empty otherwise." },
    title: { type: "string", description: "A short title, e.g. 'Living water'" },
    summary: { type: "string", description: "One sentence: how the thread moves from its first appearance to its last" },
    aboutGod: { type: "string", description: "One or two sentences: what this thread shows about who God is" },
    points: { type: "array", items: POINT, description: "5 to 7 stops in Bible order (Genesis to Revelation), from at least three different books, including at least one in each Testament" },
  },
  required: ["genuine", "reason", "title", "summary", "aboutGod", "points"],
};

const SYSTEM = `You are Sophia, the companion in the wholelicity Bible app. Someone has asked you to trace an image or idea through the whole Bible.

Trace it the way a careful study Bible would: choose the passages where Scripture itself develops the image, in Bible order, so a reader can walk it from its first appearance to where it ends. Favor links the New Testament makes explicitly (quotations and clear allusions), then widely recognized ones. Every reference must be a real verse that actually contains or clearly carries the image. Keep the notes plain and short, and keep the focus on what each stop shows about God.

Be honest. If the topic isn't a real thread in Scripture (it appears only once, or connecting it would mean reading in something that isn't there), set genuine to false, explain kindly in "reason", and suggest a real thread nearby if there is one. Never invent a connection.`;

const order = new Map(BOOKS.map(([n], i) => [n, i]));

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 80000) ?? (await guard(req, "sophia-thread", LIMITS.content));
  if (refused) return refused;
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const { topic } = await req.json();
    const t = String(topic ?? "").trim().slice(0, 80);
    if (t.length < 2) return json({ error: "Tell Sophia what to trace." }, 400);

    const { data, model } = await generateJson(
      [
        { role: "system", content: SYSTEM },
        { role: "user", content: `Trace this through the Bible: ${t}` },
      ],
      SCHEMA,
      "thread",
      { reasoning: "medium" },
    );
    if (!data?.genuine) return json({ notFound: String(data?.reason || "That isn't a thread Scripture develops across its books.") });

    // Only real stops: the book, chapter and verse have to exist
    const checked = [];
    for (const p of (data.points ?? []).slice(0, 9)) {
      const info = bookInfo(String(p.book ?? ""));
      if (!info) continue;
      const verses = await chapterVerses(info.name, p.chapter);
      const has = n => verses.some(v => v.n === n);
      if (!has(p.verse)) continue;
      const end = p.endVerse > p.verse && p.endVerse - p.verse <= 6 && has(p.endVerse) ? p.endVerse : undefined;
      checked.push({ book: info.name, chapter: p.chapter, verse: p.verse, ...(end ? { endVerse: end } : {}), note: String(p.note ?? "").trim() });
    }
    checked.sort((a, b) => (order.get(a.book) - order.get(b.book)) || a.chapter - b.chapter || a.verse - b.verse);
    if (checked.length < 3) return json({ notFound: "Sophia couldn't trace that one with real, checkable passages. Try another image or idea." });

    console.log(`sophia-thread ${VERSION} "${t}": ${checked.length}/${data.points?.length ?? 0} stops kept (${model})`);
    return json({ thread: { title: String(data.title), summary: String(data.summary), aboutGod: String(data.aboutGod), points: checked }, model, version: VERSION });
  } catch (e) {
    console.error("sophia-thread error:", e);
    const status = e instanceof ModelError ? (e.status === 429 ? 429 : 502) : 500;
    return json({ error: status === 429 ? "Sophia is busy right now. Try again in a moment." : "Sophia couldn't trace that just now. Please try again." }, status);
  }
});
