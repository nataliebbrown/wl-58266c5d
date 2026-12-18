// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-teaching: "Behind the Text with Sophia", a short teaching on a passage.
//
// POST { book, chapter, start, end, words?, crossrefs? }
//   words:     the original-language words of the passage (from the app's STEPBible data)
//   crossrefs: Treasury of Scripture Knowledge references for the passage (labels)
//
// Sophia teaches in a few stops through the passage, drawing on credible, openly
// licensed sources that the server fetches itself (Free Use Bible API):
//   - Berean Standard Bible text and footnotes (public domain)
//   - Tyndale Open Study Notes and book introductions (CC BY-SA 4.0)
//   - Matthew Henry, Jamieson-Fausset-Brown and Adam Clarke commentaries (public domain)
// Every teaching is checked before it's returned or saved:
//   - every reference must be a real book, chapter and verse
//   - any quotation must match the passage or a verse it cites
//   - every original word must be one of the passage's actual words
// Checked teachings are saved, so each passage is written once.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { isRef, named, plain } from "../_shared/clean.ts";
import { generateJson, ModelError } from "../_shared/sophiaModel.ts";
import { bookInfo, chapterVerses, type Verse } from "../_shared/bible.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/** Bump when the prompt or checks change, so old teachings are rewritten */
const VERSION = "t6";
const MAX_SPAN = 10;
const API = "https://bible.helloao.org/api";

const SOURCE_KINDS = ["setting", "original", "crossref", "notes", "commentary", "footnote", "place"];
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

const SOURCE = {
  type: "object",
  properties: {
    kind: { type: "string", enum: SOURCE_KINDS, description: "Which study tool this point draws on" },
    label: { type: "string", description: "Short label, e.g. 'Greek: agapē', 'Tyndale Study Notes', 'Matthew Henry', 'Footnote on v. 28', 'Isaiah 46:10'" },
    word: { type: "string", description: "For kind 'original': the transliteration exactly as given in THE ORIGINAL WORDS, else empty" },
    cite: { ...REF, description: "For kind 'crossref': the verse, else book '' and 0s" },
  },
  required: ["kind", "label", "word", "cite"],
};

const SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "A short headline about what this passage shows about God (max 70 characters)" },
    intro: { type: "string", description: "One or two sentences, spoken warmly, setting up the teaching" },
    stops: {
      type: "array",
      description: "3 to 5 stops through the passage in order",
      items: {
        type: "object",
        properties: {
          verseStart: { type: "integer" },
          verseEnd: { type: "integer" },
          title: { type: "string", description: "Short stop title" },
          paragraphs: { type: "array", items: { type: "string" }, description: "2 or 3 short paragraphs written to be read aloud" },
          sources: { type: "array", items: SOURCE, description: "1 to 3 sources this stop actually draws on" },
          question: { type: "string", description: "A question for the reader to answer in their own words at this stop, or empty. At least two stops should have one." },
          marks: {
            type: "array",
            description: "1 to 3 phrases in this stop's verses worth drawing on the page, each copied exactly from one verse",
            items: {
              type: "object",
              properties: {
                verse: { type: "integer" },
                phrase: { type: "string", description: "Exact words copied from that verse, 1 to 8 words" },
                style: { type: "string", enum: ["highlight", "underline", "circle"], description: "circle for a single key word" },
                title: { type: "string", description: "Short note title" },
                body: { type: "string", description: "1 or 2 sentences: what this shows about God; original-language or historical insight where helpful" },
              },
              required: ["verse", "phrase", "style", "title", "body"],
            },
          },
        },
        required: ["verseStart", "verseEnd", "title", "paragraphs", "sources", "question", "marks"],
      },
    },
    context: {
      type: "object",
      description: "For context: a real setup for the passage, in short labeled parts (one or two sentences each), drawn from THE SETTING and the notes",
      properties: {
        heading: { type: "string", description: "e.g. 'Where Paul is in his letter'" },
        who: { type: "string", description: "Who wrote it and to whom (the first readers or hearers). Where authorship is traditional or debated, say so plainly, e.g. 'Traditionally attributed to Moses'" },
        when: { type: "string", description: "When and where: the historical moment and place. Give dates as approximate, and note when scholars differ" },
        storySoFar: { type: "string", description: "What has happened in the book up to these verses" },
        background: { type: "string", description: "Culture or history the first readers took for granted that helps here, or empty" },
        why: { type: "string", description: "Why this passage matters: what is at stake in these verses" },
        cites: { type: "array", items: REF },
      },
      required: ["heading", "who", "when", "storySoFar", "background", "why", "cites"],
    },
    thread: {
      type: "object",
      description: "Follow the thread: where this passage's main theme comes from in Scripture and where it leads, ending in Christ",
      properties: {
        title: { type: "string" },
        sub: { type: "string", description: "One sentence introducing the thread" },
        rows: {
          type: "array",
          description: "4 to 6 steps in canonical order",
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
      },
      required: ["title", "sub", "rows", "endTitle", "finale"],
    },
    god: {
      type: "object",
      description: "The last stop: what this passage shows about God",
      properties: {
        title: { type: "string" },
        paragraphs: { type: "array", items: { type: "string" }, description: "1 or 2 short paragraphs" },
        question: { type: "string", description: "A question that turns the reader toward God" },
      },
      required: ["title", "paragraphs", "question"],
    },
    debrief: {
      type: "object",
      properties: {
        remember: {
          type: "array",
          description: "2 or 3 gentle recall prompts about the teaching (not a test)",
          items: { type: "object", properties: { prompt: { type: "string" }, answer: { type: "string", description: "One short sentence" } }, required: ["prompt", "answer"] },
        },
        word: {
          type: "object",
          description: "One original word from the passage worth remembering",
          properties: {
            word: { type: "string", description: "Transliteration exactly as given in THE ORIGINAL WORDS" },
            meaning: { type: "string" },
            verse: { type: "integer" },
            why: { type: "string", description: "One sentence: why it matters here" },
          },
          required: ["word", "meaning", "verse", "why"],
        },
        connect: {
          type: "object",
          properties: { cite: REF, prompt: { type: "string", description: "How this verse connects to the passage, as a question" } },
          required: ["cite", "prompt"],
        },
        respond: { type: "string", description: "A short prompt to respond to God: prayer, worship, trust or obedience" },
      },
      required: ["remember", "word", "connect", "respond"],
    },
  },
  required: ["title", "intro", "context", "stops", "thread", "god", "debrief"],
};

const SYSTEM = `You are Sophia, the teacher in the wholelicity Bible app. You write "Behind the Text with Sophia": a short spoken-style teaching through a passage, like a thoughtful podcast host who has done the homework.

GOD-CENTERED READING — WL's core principle for Scripture:
- The Bible is first and foremost God's revelation of Himself. God is the main character of every passage — not the reader.
- Always help the reader ask "What does this show me about God — His character, His ways, His promises, His work in Christ?" before "What does this mean for me?"
- Application flows from who God is: responding to God (trust, worship, obedience, repentance), not self-improvement.

HOW TO TEACH:
- Walk through the passage in order, a few verses per stop. Each stop explains what is happening and why it matters.
- Draw on the study material you are given, only where it adds something real: the setting (book introduction), original words, cross-references, study notes, classic commentary, footnotes, places (where something happens, and how certain the location is). Name the place in a place source's label. Name the source of each point in that stop's sources.
- At each stop, choose 1 to 3 phrases to draw on the page (highlight, underline or circle), copied exactly from the verse, each with a short note.
- Open with real context, in short labeled parts: who wrote it and to whom, when and where, the story so far, any background the first readers took for granted, and why these verses matter. Base it on THE SETTING and the notes. Then, after the stops, follow the thread of the passage's main theme through Scripture to Christ.
- Ask the reader questions at some stops, to answer in their own words. Good questions are open and observational ("What do you notice about…?"), never quizzes.
- Write to be heard: short sentences, warm and plain. No filler, no hype.

ACCURACY RULES (your work is checked automatically; anything that fails is removed):
- Cite real references only: correct book names, chapters and verses.
- Do not quote Scripture except the passage or a verse you cite in that same stop. Never invent quotations.
- Original words: use only words listed in THE ORIGINAL WORDS, with their transliteration exactly as given, and meanings in line with their gloss.
- Historical and theological claims: only what the study material supports or what is broadly agreed. If something is debated, say so briefly.
- Authorship and dates of biblical books are often debated: present a traditional view as traditional ("traditionally attributed to…"), and when giving a date, say when scholars hold different dates (e.g. "traditionally dated around…, though many scholars date it later").`;

// ---- Study material (fetched here, so it can be trusted) ----

const textOf = content =>
  (content ?? [])
    .map(part => (typeof part === "string" ? part : part?.text ?? part?.content?.map?.(p => (typeof p === "string" ? p : p?.text ?? "")).join(" ") ?? ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

async function getJson(url: string) {
  try {
    const res = await fetch(url);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** Notes or commentary on the passage's verses (trimmed) */
async function commentary(source: string, usfm: string, chapter: number, start: number, end: number, max: number) {
  const data = await getJson(`${API}/c/${source}/${usfm}/${chapter}.json`);
  if (!data) return "";
  const rows = (data.chapter?.content ?? [])
    .filter(i => i.type === "verse" && i.number >= start - 1 && i.number <= end)
    .map(i => `v${i.number}: ${textOf(i.content)}`);
  const all = rows.join("\n");
  return all.length > max ? `${all.slice(0, max)}…` : all;
}

async function bookIntro(usfm: string) {
  const data = await getJson(`${API}/c/tyndale/books.json`);
  const intro = data?.books?.find(b => b.id === usfm)?.introduction ?? "";
  return intro.length > 1200 ? `${intro.slice(0, 1200)}…` : intro;
}

async function footnotes(usfm: string, chapter: number, start: number, end: number) {
  const data = await getJson(`${API}/BSB/${usfm}/${chapter}.json`);
  return (data?.chapter?.footnotes ?? [])
    .filter(f => f.reference?.chapter === chapter && f.reference.verse >= start && f.reference.verse <= end)
    .map(f => `v${f.reference.verse}: ${String(f.text).trim()}`)
    .join("\n");
}

// ---- Checking ----

const norm = (s: string) => s.toLowerCase().replace(/[“”"‘’'.,;:!?()\[\]—–-]/g, " ").replace(/\s+/g, " ").trim();
const short = (book: string) => (book === "Psalms" ? "Psalm" : book);
const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");

function refLabel(r) {
  const b = short(r.book);
  if (!r.verse) return `${b} ${r.chapter}`;
  return r.endVerse && r.endVerse > r.verse ? `${b} ${r.chapter}:${r.verse}–${r.endVerse}` : `${b} ${r.chapter}:${r.verse}`;
}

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

function quotesOk(text: string, allowed: string[]) {
  const quotes = [...String(text).matchAll(/[“"]([^”"]{12,})[”"]/g)].map(m => norm(m[1]));
  if (!quotes.length) return true;
  const pool = allowed.map(norm);
  return quotes.every(q => pool.some(a => a.includes(q)));
}

async function checkTeaching(raw, book: string, chapter: number, passage: Verse[], words, places = []) {
  const passageText = passage.map(v => v.text);
  const first = passage[0].n;
  const last = passage[passage.length - 1].n;
  const findWord = (w: string) => {
    const p = plain(String(w ?? ""));
    return p ? words.find(x => plain(x.translit) === p || plain(x.original) === p) : null;
  };
  const sourcesOut = new Map();

  const stops = [];
  for (const s of (raw.stops ?? []).slice(0, 6)) {
    let vs = Math.max(first, Number(s.verseStart) || first);
    let ve = Math.min(last, Number(s.verseEnd) || vs);
    if (ve < vs) ve = vs;
    const srcs = [];
    const allowed = [...passageText];
    for (const src of (s.sources ?? []).slice(0, 4)) {
      const kind = SOURCE_KINDS.includes(src.kind) ? src.kind : null;
      if (!kind) continue;
      if (kind === "crossref") {
        const c = await checkRef(src.cite);
        if (!c) continue;
        allowed.push(c.text);
        sourcesOut.set(c.label, c);
        srcs.push({ kind, label: c.label, ref: c.ref });
      } else if (kind === "original") {
        const w = findWord(src.word);
        if (!w) continue;
        srcs.push({ kind, label: `${w.lang === "G" ? "Greek" : "Hebrew"}: ${w.translit}`, word: { original: w.original, translit: w.translit, gloss: w.gloss, strong: w.strong, verse: w.verse } });
      } else if (kind === "place") {
        // Only a place that's really in the passage
        const label = String(src.label ?? "");
        const pl = places.find(p => label.toLowerCase().includes(p.name.toLowerCase()));
        if (!pl) continue;
        srcs.push({ kind, label: `On the map: ${pl.name}` });
      } else {
        srcs.push({ kind, label: String(src.label ?? "").slice(0, 60) || kind });
      }
    }
    const paragraphs = (s.paragraphs ?? []).map(String).filter(p => p.trim() && quotesOk(p, allowed)).slice(0, 3);
    if (!paragraphs.length) continue;
    // Drawings: exact words in a verse of this stop
    const marks = [];
    for (const m of (s.marks ?? []).slice(0, 4)) {
      const verse = passage.find(v => v.n === Number(m.verse) && v.n >= vs && v.n <= ve);
      const phrase = String(m.phrase ?? "").trim();
      if (!verse || phrase.length < 2 || !verse.text.includes(phrase)) continue;
      if (marks.some(x => x.verse === verse.n && x.phrase === phrase)) continue;
      if (!quotesOk(`${m.title} ${m.body}`, allowed)) continue;
      marks.push({ verse: verse.n, phrase, style: ["highlight", "underline", "circle"].includes(m.style) ? m.style : "underline", note: { title: String(m.title ?? "").slice(0, 80), body: String(m.body ?? "") } });
    }
    stops.push({
      id: `s${stops.length + 1}`,
      verses: [vs, ve],
      title: String(s.title ?? "").slice(0, 80) || `Verses ${vs}–${ve}`,
      paragraphs,
      sources: srcs,
      question: String(s.question ?? "").trim() || undefined,
      marks,
    });
  }

  // For context
  const ctxCites = [];
  for (const r of (raw.context?.cites ?? []).slice(0, 3)) {
    const c = await checkRef(r);
    if (c && !ctxCites.some(x => x.label === c.label)) {
      ctxCites.push(c);
      sourcesOut.set(c.label, c);
    }
  }
  const ctxAllowed = [...passageText, ...ctxCites.map(x => x.text)];
  const ctxPart = (label: string, v) => {
    const text = String(v ?? "").trim();
    return text && quotesOk(text, ctxAllowed) ? { label, text } : null;
  };
  const ctxParts = [
    ctxPart("Who and to whom", raw.context?.who),
    ctxPart("When and where", raw.context?.when),
    ctxPart("The story so far", raw.context?.storySoFar),
    ctxPart("Background", raw.context?.background),
    ctxPart("Why it matters here", raw.context?.why),
  ].filter(Boolean);

  // Follow the thread: real references, in the order given
  const rows = [];
  for (const r of (raw.thread?.rows ?? []).slice(0, 7)) {
    const c = await checkRef(r.cite);
    if (!c || !quotesOk(r.note, [c.text, ...passageText])) continue;
    sourcesOut.set(c.label, c);
    rows.push({ icon: ICONS.includes(r.icon) ? r.icon : "star", to: String(r.to).slice(0, 40), note: String(r.note), cite: { label: c.label, ref: c.ref } });
  }
  const thread = rows.length >= 3
    ? { title: String(raw.thread?.title ?? "Follow the thread"), sub: String(raw.thread?.sub ?? ""), rows, end: { title: String(raw.thread?.endTitle ?? "Christ"), finale: quotesOk(String(raw.thread?.finale ?? ""), passageText) ? String(raw.thread?.finale ?? "") : "" } }
    : null;

  const godParas = (raw.god?.paragraphs ?? []).map(String).filter(p => p.trim() && quotesOk(p, passageText)).slice(0, 2);

  // Debrief
  const remember = (raw.debrief?.remember ?? [])
    .filter(r => r?.prompt && quotesOk(`${r.prompt} ${r.answer ?? ""}`, passageText))
    .slice(0, 3)
    .map(r => ({ prompt: String(r.prompt), answer: String(r.answer ?? "") }));
  const dw = raw.debrief?.word;
  const w = dw && findWord(dw.word);
  const word = w ? { original: w.original, translit: w.translit, gloss: w.gloss, strong: w.strong, verse: w.verse, meaning: String(dw.meaning ?? w.gloss), why: String(dw.why ?? "") } : null;
  const cc = raw.debrief?.connect?.cite ? await checkRef(raw.debrief.connect.cite) : null;
  if (cc) sourcesOut.set(cc.label, cc);
  const connect = cc ? { label: cc.label, ref: cc.ref, text: cc.text.length > 260 ? `${cc.text.slice(0, 257)}…` : cc.text, prompt: String(raw.debrief.connect.prompt ?? "") } : null;

  const label = `${short(book)} ${chapter}:${first}${last > first ? `–${last}` : ""}`;
  const enough = stops.length >= 3 && godParas.length >= 1;
  return {
    enough,
    teaching: {
      id: `teaching:${book}:${chapter}:${first}-${last}`,
      book,
      chapter,
      start: first,
      end: last,
      label,
      title: String(raw.title ?? label).slice(0, 90),
      intro: String(raw.intro ?? ""),
      verses: passage.map(v => ({ n: v.n, text: v.text })),
      context: ctxParts.length ? { heading: String(raw.context?.heading ?? "For context").slice(0, 80), paragraphs: ctxParts.map(p => p.text), parts: ctxParts, cites: ctxCites.map(({ label, ref }) => ({ label, ref })) } : null,
      thread,
      stops,
      god: { title: String(raw.god?.title ?? "What this shows you about God"), paragraphs: godParas, question: String(raw.god?.question ?? "").trim() || undefined },
      debrief: { remember, word, connect, respond: String(raw.debrief?.respond ?? "").trim() || "Take a moment to respond to God in prayer." },
      sources: [...sourcesOut.values()].map(({ label, ref, text }) => ({ label, ref, text: text.length > 220 ? `${text.slice(0, 217)}…` : text })),
    },
  };
}

// ---- Saved teachings ----

const REST = () => `${Deno.env.get("SUPABASE_URL")}/rest/v1/teachings`;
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
    await fetch(REST(), { method: "POST", headers: { ...adminHeaders(), Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ key, data, model }) });
  } catch (e) {
    console.warn("Couldn't save teaching:", e);
  }
}

// ---- Handler ----

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 80000) ?? (await guard(req, "sophia-teaching", LIMITS.content));
  if (refused) return refused;
  try {
    const body = await req.json();
    const info = bookInfo(String(body.book ?? ""));
    const chapter = Number(body.chapter);
    if (!info || !Number.isInteger(chapter) || chapter < 1 || chapter > info.chapters) return json({ error: "That passage wasn't found." }, 400);

    const all = await chapterVerses(info.name, chapter);
    if (!all.length) return json({ error: "Couldn't load the passage. Please try again." }, 502);
    const lastN = all[all.length - 1].n;
    let start = Math.max(all[0].n, Number(body.start) || 1);
    let end = Math.min(lastN, Number(body.end) || start + 5, start + MAX_SPAN - 1);
    if (end < start) end = start;
    const passage = all.filter(v => v.n >= start && v.n <= end);
    if (!passage.length) return json({ error: "That passage wasn't found." }, 400);
    start = passage[0].n;
    end = passage[passage.length - 1].n;

    const key = `${VERSION}:BSB:${info.name}:${chapter}:${start}-${end}`;
    const saved = await loadSaved(key);
    if (saved) return json({ teaching: { ...saved.data, generated: { model: saved.model, createdAt: saved.created_at, cached: true } } });

    // The passage's original words (from the app's STEPBible data), limited and cleaned
    const words = (Array.isArray(body.words) ? body.words : [])
      .slice(0, 80)
      .map(w => ({
        verse: Number(w.verse),
        original: plain(w.original, 40).replace(/[A-Za-z0-9]/g, ""),
        translit: plain(w.translit, 40),
        gloss: plain(w.gloss, 50),
        strong: String(w.strong ?? "").slice(0, 12),
        lang: String(w.strong ?? "").startsWith("G") ? "G" : "H",
      }))
      .filter(w => w.verse >= start && w.verse <= end && w.translit && /^[HG]\d/.test(w.strong));
    const crossrefs = (Array.isArray(body.crossrefs) ? body.crossrefs : []).slice(0, 40).map(s => String(s).trim()).filter(isRef);
    // Only places really named in this chapter (checked against the BSB read here)
    const chapterText = all.map(v => v.text).join(" ");
    // Places in the passage (OpenBible.info geodata, from the app)
    const places = (Array.isArray(body.places) ? body.places : []).slice(0, 12).map(p => ({
      name: plain(p.name, 60),
      type: plain(p.type, 30),
      verses: (Array.isArray(p.verses) ? p.verses : []).map(Number).filter(Number.isInteger).slice(0, 10),
      confidence: Number(p.confidence) || 0,
      description: plain(p.description, 140),
    })).filter(p => p.name && named(p.name, chapterText));

    const [intro, notes, henry, jfb, clarke, feet] = await Promise.all([
      bookIntro(info.usfm),
      commentary("tyndale", info.usfm, chapter, start, end, 2400),
      commentary("matthew-henry", info.usfm, chapter, start, end, 1600),
      commentary("jamieson-fausset-brown", info.usfm, chapter, start, end, 1200),
      commentary("adam-clarke", info.usfm, chapter, start, end, 900),
      footnotes(info.usfm, chapter, start, end),
    ]);

    const around = all.filter(v => v.n >= start - 10 && v.n <= end + 5).map(v => `${v.n} ${v.text}`).join("\n");
    const user = `Write "Behind the Text with Sophia" on ${short(info.name)} ${chapter}:${start}–${end} (Berean Standard Bible).

THE PASSAGE:
${passage.map(v => `${v.n} ${v.text}`).join("\n")}

THE VERSES AROUND IT (for context):
${around}

THE SETTING (Tyndale book introduction):
${intro || "(none)"}

STUDY NOTES (Tyndale Open Study Notes):
${notes || "(none)"}

CLASSIC COMMENTARY — Matthew Henry:
${henry || "(none)"}

CLASSIC COMMENTARY — Jamieson-Fausset-Brown:
${jfb || "(none)"}

CLASSIC COMMENTARY — Adam Clarke:
${clarke || "(none)"}

FOOTNOTES (BSB):
${feet || "(none)"}

THE ORIGINAL WORDS (verse · transliteration · original · gloss · Strong's):
${words.map(w => `${w.verse} · ${w.translit} · ${w.original} · ${w.gloss} · ${w.strong}`).join("\n") || "(none)"}

CROSS-REFERENCES (Treasury of Scripture Knowledge):
${crossrefs.join("; ") || "(none)"}

PLACES IN THE PASSAGE (OpenBible.info; confidence 0–1000 in the location):
${places.map(p => `${p.name} (${p.type}) · v${p.verses.join(",")} · confidence ${p.confidence}${p.description ? ` · ${p.description}` : ""}`).join("\n") || "(none)"}`;

    let best = null;
    let model = "";
    for (let attempt = 0; attempt < 2 && !best?.enough; attempt++) {
      const out = await generateJson(
        [
          { role: "system", content: SYSTEM },
          { role: "user", content: attempt ? `${user}\n\nYour last draft didn't pass the checks: copy drawn phrases exactly from the verse text, cite only real verses, quote only the passage or cited verses, and use original words exactly as listed.` : user },
        ],
        SCHEMA,
        "teaching",
        // Light thinking keeps the first write quick; the checks catch what matters
        { reasoning: "low" }
      );
      model = out.model;
      const checked = await checkTeaching(out.data, info.name, chapter, passage, words, places);
      if (!best || checked.enough) best = checked;
    }

    if (!best?.enough) return json({ error: "Sophia couldn't write a teaching for this passage that passed every check. Please try another passage." }, 422);

    await save(key, best.teaching, model);
    return json({ teaching: { ...best.teaching, generated: { model, createdAt: new Date().toISOString(), cached: false } } });
  } catch (error) {
    console.error("Teaching error:", error);
    const status = error instanceof ModelError && error.status === 429 ? 429 : 500;
    return json({ error: status === 429 ? "Sophia is busy right now. Please try again in a moment." : "Something went wrong with this teaching. Please try again." }, status);
  }
});
