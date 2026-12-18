// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-discovery: Sophia writes a deep dive ("discovery") on any passage.
//
// POST { book, chapter, verse }            -> the passage around that verse
// POST { book, chapter, start, end }       -> an exact passage
//
// Every discovery is checked against the Berean Standard Bible before it's
// returned or saved:
//   - every marked phrase must appear word for word in its verse
//   - every reference must be a real book, chapter and verse
//   - any quotation must match the passage or a verse it cites
// Anything that fails is dropped; if too little survives, Sophia tries again.
// Checked discoveries are saved, so each passage is written once.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { generateJson, ModelError } from "../_shared/sophiaModel.ts";
import { bookInfo, chapterVerses, type Verse } from "../_shared/bible.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/** Bump when the prompt or checks change, so old discoveries are rewritten */
const VERSION = "v1";
/** Verses in a generated passage */
const SPAN = 5;

const ICONS = ["altar", "star", "bowl", "sheaf", "hands", "crook", "crown", "broken", "search", "cross", "water", "pole", "globe", "eye", "sun"];

// ---- Shape the model writes ----

const REF = {
  type: "object",
  properties: {
    book: { type: "string", description: "Full book name as in the BSB, e.g. Genesis, Psalms, 1 Corinthians" },
    chapter: { type: "integer" },
    verse: { type: "integer", description: "First verse, or 0 for the whole chapter" },
    endVerse: { type: "integer", description: "Last verse of a range, or 0" },
  },
  required: ["book", "chapter", "verse", "endVerse"],
};

const SCHEMA = {
  type: "object",
  properties: {
    heading: { type: "string", description: "A short, intriguing headline about what this passage shows about God (max 70 characters)" },
    intro: { type: "string", description: "One or two sentences setting up the discovery" },
    context: {
      type: "object",
      properties: {
        heading: { type: "string", description: "e.g. 'Where Paul is in his letter'" },
        paragraphs: { type: "array", items: { type: "string" }, description: "Two short paragraphs: what was going on before these verses" },
        cites: { type: "array", items: REF },
      },
      required: ["heading", "paragraphs", "cites"],
    },
    marks: {
      type: "array",
      description: "4 to 6 phrases worth noticing, each copied exactly from one verse of the passage",
      items: {
        type: "object",
        properties: {
          verse: { type: "integer" },
          phrase: { type: "string", description: "Exact words copied from that verse, 1 to 8 words" },
          style: { type: "string", enum: ["highlight", "underline", "circle"], description: "circle for a single key word" },
          title: { type: "string", description: "Short note title" },
          body: { type: "string", description: "2 to 3 sentences: what this shows about God; original-language or historical insight where helpful" },
          cites: { type: "array", items: REF },
        },
        required: ["verse", "phrase", "style", "title", "body", "cites"],
      },
    },
    thread: {
      type: "object",
      description: "A thread through Scripture: where this theme comes from and where it leads, ending in Christ",
      properties: {
        title: { type: "string" },
        sub: { type: "string", description: "One or two sentences introducing the thread" },
        rows: {
          type: "array",
          description: "5 or 6 steps in canonical order",
          items: {
            type: "object",
            properties: {
              icon: { type: "string", enum: ICONS },
              to: { type: "string", description: "Short name: a person, place or book" },
              note: { type: "string", description: "One sentence" },
              cite: REF,
            },
            required: ["icon", "to", "note", "cite"],
          },
        },
        endTitle: { type: "string", description: "Where the thread ends, e.g. 'Christ, the Good Shepherd'" },
        finale: { type: "string", description: "One or two sentences" },
        endCites: { type: "array", items: REF },
      },
      required: ["title", "sub", "rows", "endTitle", "finale", "endCites"],
    },
    reflection: { type: "string", description: "One personal reflection question that turns the reader toward God" },
  },
  required: ["heading", "intro", "context", "marks", "thread", "reflection"],
};

const SYSTEM = `You are Sophia, the study guide in the wholelicity Bible app. You write "discoveries": short, careful deep dives into a passage for thoughtful, long-time readers who want to see something fresh in familiar text.

GOD-CENTERED READING — WL's core principle for Scripture:
- The Bible is first and foremost God's revelation of Himself. God is the main character of every passage — not the reader.
- Always help the reader ask "What does this show me about God — His character, His ways, His promises, His work in Christ?" before "What does this mean for me?"
- Application flows from who God is: responding to God (trust, worship, obedience, repentance), not self-improvement.

ACCURACY RULES (your work is checked automatically; anything that fails is removed):
- Mark phrases must be copied EXACTLY, word for word, from the verse text you are given (Berean Standard Bible).
- Cite real references only: correct book names, chapters and verses. Prefer well-known, clearly relevant passages.
- Do not quote Scripture except the passage you are given or a verse you cite in that same item. Never invent quotations.
- Original-language notes: give the transliterated word and its meaning; only claims widely held in standard lexicons.
- Historical notes: only what is broadly agreed by mainstream scholarship. If something is debated, say so briefly.
- Write warmly and plainly. No filler, no hype. Keep each note short.`;

// ---- Checking ----

const norm = (s: string) => s.toLowerCase().replace(/[“”"‘’'.,;:!?()\[\]—–-]/g, " ").replace(/\s+/g, " ").trim();
const short = (book: string) => (book === "Psalms" ? "Psalm" : book);

function refLabel(r) {
  const b = short(r.book);
  if (!r.verse) return `${b} ${r.chapter}`;
  return r.endVerse && r.endVerse > r.verse ? `${b} ${r.chapter}:${r.verse}–${r.endVerse}` : `${b} ${r.chapter}:${r.verse}`;
}

/** A real reference, with its BSB text; null if it doesn't exist */
async function checkRef(r) {
  const info = r && bookInfo(String(r.book ?? ""));
  const chapter = Number(r?.chapter);
  if (!info || !Number.isInteger(chapter) || chapter < 1 || chapter > info.chapters) return null;
  const verses = await chapterVerses(info.name, chapter);
  if (!verses.length) return null;
  const v = Number(r.verse) || 0;
  const ev = Number(r.endVerse) || 0;
  if (v && !verses.some(x => x.n === v)) return null;
  if (ev && (ev < v || !verses.some(x => x.n === ev))) return null;
  const text = v ? verses.filter(x => x.n >= v && x.n <= (ev || v)).map(x => x.text).join(" ") : verses.slice(0, 3).map(x => x.text).join(" ");
  const ref = { book: info.name, chapter, verse: v || undefined, endVerse: ev && ev > v ? ev : undefined };
  return { label: refLabel(ref), ref, text };
}

/** Quotations in `text` must appear in one of the allowed texts */
function quotesOk(text: string, allowed: string[]) {
  const quotes = [...String(text).matchAll(/[“"]([^”"]{12,})[”"]/g)].map(m => norm(m[1]));
  if (!quotes.length) return true;
  const pool = allowed.map(norm);
  return quotes.every(q => pool.some(a => a.includes(q)));
}

async function checkDiscovery(raw, book: string, chapter: number, passage: Verse[]) {
  const sources = new Map<string, { label: string; ref: unknown; text: string }>();
  const passageText = passage.map(v => v.text);
  const cites = async (list = []) => {
    const out = [];
    for (const r of list.slice(0, 4)) {
      const c = await checkRef(r);
      if (c && !out.some(x => x.label === c.label)) {
        out.push(c);
        sources.set(c.label, c);
      }
    }
    return out;
  };

  // Marks: exact words in the right verse, quotations backed by the passage or the note's own references
  const verses = passage.map(v => ({ n: v.n, text: v.text, marks: [] }));
  for (const m of (raw.marks ?? []).slice(0, 8)) {
    const v = verses.find(x => x.n === Number(m.verse));
    const phrase = String(m.phrase ?? "").trim();
    if (!v || phrase.length < 2 || !v.text.includes(phrase)) continue;
    if (v.marks.some(x => x.phrase === phrase)) continue;
    const c = await cites(m.cites);
    if (!quotesOk(`${m.title} ${m.body}`, [...passageText, ...c.map(x => x.text)])) continue;
    v.marks.push({
      phrase,
      style: ["highlight", "underline", "circle"].includes(m.style) ? m.style : "underline",
      note: { title: String(m.title).slice(0, 80), body: String(m.body), cites: c.map(({ label, ref }) => ({ label, ref })) },
    });
  }

  // Thread: real references, in the order given
  const rows = [];
  for (const r of (raw.thread?.rows ?? []).slice(0, 7)) {
    const c = await checkRef(r.cite);
    if (!c || !quotesOk(r.note, [c.text, ...passageText])) continue;
    sources.set(c.label, c);
    rows.push({ icon: ICONS.includes(r.icon) ? r.icon : "star", to: String(r.to).slice(0, 40), note: String(r.note), cite: { label: c.label, ref: c.ref } });
  }
  const endCites = await cites(raw.thread?.endCites);

  // Context: paragraphs whose quotations check out
  const ctxCites = await cites(raw.context?.cites);
  const ctxAllowed = [...passageText, ...ctxCites.map(x => x.text)];
  const paragraphs = (raw.context?.paragraphs ?? []).map(String).filter(p => p.trim() && quotesOk(p, ctxAllowed)).slice(0, 3);

  const markCount = verses.reduce((n, v) => n + v.marks.length, 0);
  const finaleOk = quotesOk(`${raw.thread?.finale ?? ""}`, [...passageText, ...endCites.map(x => x.text)]);
  const enough = markCount >= 3 && rows.length >= 3 && paragraphs.length >= 1;

  const first = passage[0].n;
  const last = passage[passage.length - 1].n;
  const label = `${short(book)} ${chapter}:${first}${last > first ? `–${last}` : ""}`;

  return {
    enough,
    discovery: {
      id: `generated:${book}:${chapter}:${first}-${last}`,
      walkthrough: {
        book,
        chapter,
        label,
        minutes: 6,
        heading: String(raw.heading ?? label).slice(0, 90),
        intro: String(raw.intro ?? ""),
        context: { heading: String(raw.context?.heading ?? "For context"), paragraphs, cites: ctxCites.map(({ label, ref }) => ({ label, ref })) },
        verses,
        threadTitle: String(raw.thread?.title ?? "Follow the thread"),
        threadSub: String(raw.thread?.sub ?? ""),
        finale: finaleOk ? String(raw.thread?.finale ?? "") : "",
      },
      thread: {
        title: String(raw.thread?.title ?? "Follow the thread"),
        sub: String(raw.thread?.sub ?? ""),
        rows,
        end: { title: String(raw.thread?.endTitle ?? "Christ"), cites: endCites.map(({ label, ref }) => ({ label, ref })) },
      },
      reflection: String(raw.reflection ?? "What does this passage show you about God?"),
      sources: [...sources.values()].map(({ label, ref, text }) => ({ label, ref, text: text.length > 220 ? `${text.slice(0, 217)}…` : text })),
    },
  };
}

// ---- Saved discoveries ----

const REST = () => `${Deno.env.get("SUPABASE_URL")}/rest/v1/discoveries`;
const adminHeaders = () => {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  return { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
};

async function loadSaved(key: string) {
  try {
    const res = await fetch(`${REST()}?key=eq.${encodeURIComponent(key)}&select=data,model,created_at`, { headers: adminHeaders() });
    const rows = res.ok ? await res.json() : [];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

async function save(key: string, data, model: string) {
  try {
    await fetch(REST(), {
      method: "POST",
      headers: { ...adminHeaders(), Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ key, data, model }),
    });
  } catch (e) {
    console.warn("Couldn't save discovery:", e);
  }
}

// ---- Handler ----

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 80000) ?? (await guard(req, "sophia-discovery", LIMITS.content));
  if (refused) return refused;
  try {
    const body = await req.json();
    const info = bookInfo(String(body.book ?? ""));
    const chapter = Number(body.chapter);
    if (!info || !Number.isInteger(chapter) || chapter < 1 || chapter > info.chapters) return json({ error: "That passage wasn't found." }, 400);

    const all = await chapterVerses(info.name, chapter);
    if (!all.length) return json({ error: "Couldn't load the passage. Please try again." }, 502);

    // The passage: an exact range, or a few verses around the chosen one
    let start: number;
    let end: number;
    if (body.start) {
      start = Number(body.start);
      end = Math.min(Number(body.end) || start + SPAN - 1, start + 7);
    } else {
      const v = Number(body.verse) || 1;
      start = Math.max(all[0].n, v - 1);
      end = start + SPAN - 1;
    }
    const lastN = all[all.length - 1].n;
    end = Math.min(end, lastN);
    start = Math.max(all[0].n, Math.min(start, end));
    const passage = all.filter(v => v.n >= start && v.n <= end);
    if (!passage.length) return json({ error: "That passage wasn't found." }, 400);

    const key = `${VERSION}:BSB:${info.name}:${chapter}:${start}-${end}`;
    const saved = await loadSaved(key);
    if (saved) return json({ discovery: { ...saved.data, generated: { model: saved.model, createdAt: saved.created_at, cached: true } } });

    // The chapter around it, for context
    const around = all.filter(v => v.n >= start - 12 && v.n <= end + 6).map(v => `${v.n} ${v.text}`).join("\n");
    const user = `Write a discovery on ${short(info.name)} ${chapter}:${start}–${end} (Berean Standard Bible).

THE PASSAGE (mark phrases only from these verses, copied exactly):
${passage.map(v => `${v.n} ${v.text}`).join("\n")}

THE VERSES AROUND IT (for context only):
${around}`;

    let best = null;
    let model = "";
    for (let attempt = 0; attempt < 2 && !best?.enough; attempt++) {
      const out = await generateJson(
        [
          { role: "system", content: SYSTEM },
          { role: "user", content: attempt ? `${user}\n\nYour last draft didn't pass the checks: copy mark phrases exactly from the verse text, and cite only real verses.` : user },
        ],
        SCHEMA,
        "discovery"
      );
      model = out.model;
      const checked = await checkDiscovery(out.data, info.name, chapter, passage);
      if (!best || checked.enough) best = checked;
    }

    if (!best?.enough) return json({ error: "Sophia couldn't write a discovery for this passage that passed every check. Please try another verse." }, 422);

    await save(key, best.discovery, model);
    return json({ discovery: { ...best.discovery, generated: { model, createdAt: new Date().toISOString(), cached: false } } });
  } catch (error) {
    console.error("Discovery error:", error);
    const status = error instanceof ModelError && error.status === 429 ? 429 : 500;
    return json({ error: status === 429 ? "Sophia is busy right now. Please try again in a moment." : "Something went wrong writing this discovery. Please try again." }, status);
  }
});
