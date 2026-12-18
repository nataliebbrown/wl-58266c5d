// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-scholars: "Where scholars differ" on a chapter.
//
// POST { book, chapter, places? }
//   places: the chapter's places with their location confidence (OpenBible.info, from the app)
//
// Only real, documented questions: where interpreters land differently, where a
// word or phrase can be translated more than one way, where manuscripts differ,
// where dates, authorship or history are uncertain, where a place's location is
// unknown. Often there are none, and then the answer is an empty list. Each
// question must be backed by the study material the server fetches itself:
//   - BSB footnotes (alternate renderings, manuscript notes)
//   - Tyndale Open Study Notes and book introduction
//   - Matthew Henry, Jamieson-Fausset-Brown, Adam Clarke, John Gill
// and is checked: real verses, quotations that match, a manuscript or translation
// question only where a footnote on that verse says so, a place question only for
// a place whose location is actually uncertain.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { named, plain } from "../_shared/clean.ts";
import { generateJson, ModelError } from "../_shared/sophiaModel.ts";
import { bookInfo, chapterVerses } from "../_shared/bible.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const VERSION = "d9";
const API = "https://bible.helloao.org/api";
const KINDS = ["interpretation", "translation", "manuscript", "history", "place"];

const SCHEMA = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      description: "Real, documented open questions in this chapter, most significant first (0 to 5). Empty if there are none.",
      items: {
        type: "object",
        properties: {
          verseStart: { type: "integer" },
          verseEnd: { type: "integer" },
          kind: { type: "string", enum: KINDS },
          question: { type: "string", description: "The open question, plainly, e.g. 'Who are the “sons of God” in verse 2?'" },
          agreed: { type: "string", description: "What scholars broadly agree on here (one or two sentences)" },
          views: {
            type: "array",
            description: "The main views, each stated fairly, as its holders would put it (2 to 4). For 'history' or 'place' questions with no named positions, this may hold the possibilities.",
            items: {
              type: "object",
              properties: {
                view: { type: "string", description: "One or two sentences" },
                heldBy: { type: "string", description: "Who holds it, broadly: e.g. 'Many early church fathers', 'Most Reformed commentators', 'A number of modern scholars'. No invented names." },
              },
              required: ["view", "heldBy"],
            },
          },
          unknown: { type: "string", description: "What honestly remains unknown, or empty" },
          god: { type: "string", description: "What the passage shows about God whichever view is right (one sentence)" },
          source: { type: "string", enum: ["footnote", "notes", "commentary", "places"], description: "Where in the study material this question is documented" },
          sourceLabel: { type: "string", description: "e.g. 'BSB footnote on v. 2', 'Tyndale Study Notes', 'Matthew Henry', 'Adam Clarke'" },
        },
        required: ["verseStart", "verseEnd", "kind", "question", "agreed", "views", "unknown", "god", "source", "sourceLabel"],
      },
    },
  },
  required: ["questions"],
};

const SYSTEM = `You are Sophia, the study guide in the wholelicity Bible app. You write "Where scholars differ": the honest open questions in a chapter.

List the open questions that the study material you are given actually raises: places where a footnote, the study notes, or a commentary records different views, alternative renderings, manuscript differences, or uncertainty. Never invent disagreement the material doesn't record. If it records none, return an empty list.

What counts:
- interpretation: interpreters genuinely land in different places on what a passage means
- translation: a word or phrase can be rendered more than one way, AND the alternative changes the meaning (only if a footnote on that verse gives the alternative). Not a different shade of the same word.
- manuscript: ancient manuscripts differ (only if a footnote on that verse says so)
- history: dates, authorship, or historical details that are uncertain or debated
- place: a location that is uncertain (only for places listed as uncertain)

What does NOT count: a question the text itself plainly answers; a nuance of a word's meaning that no one disputes; a point every tradition reads the same way; anything you would have to stretch to call a debate.

How to write:
- State each view fairly, the way its own holders would put it. Do not pick a winner.
- Say who holds each view only broadly (traditions, eras, "many scholars"); never invent names or numbers.
- Say what is broadly agreed, and what remains unknown.
- Always note what the passage shows about God that every view shares (God is the main character of Scripture).
- Short, plain, warm. No hype.
- Do not quote Scripture except verses of this chapter.`;

const textOf = content =>
  (content ?? [])
    .map(part => (typeof part === "string" ? part : part?.text ?? ""))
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

/** Every note on each verse, for checking that a question is really raised there */
const byVerse = new Map<number, string[]>();
async function commentary(source: string, usfm: string, chapter: number, max: number) {
  const data = await getJson(`${API}/c/${source}/${usfm}/${chapter}.json`);
  if (!data) return "";
  const rows = (data.chapter?.content ?? []).filter(i => i.type === "verse");
  for (const i of rows) {
    const list = byVerse.get(i.number) ?? [];
    list.push(textOf(i.content));
    byVerse.set(i.number, list);
  }
  const all = rows.map(i => `v${i.number}: ${textOf(i.content)}`).join("\n");
  return all.length > max ? `${all.slice(0, max)}…` : all;
}

/** Words that show the notes really record differing views or uncertainty */
const DIFFER = /\b(some (?:scholars|interpreters|commentators|think|take|understand|suggest|hold|read|see|say)|others|other interpreters|interpreters|debated|disputed|uncertain|unclear|unknown|may refer|might refer|possibly|perhaps|either|alternatively|various|several (?:views|interpretations)|views|interpretations|opinions|it is not certain|no one knows|not clear)\b/i;

const norm = (s: string) => s.toLowerCase().replace(/[“”"‘’'.,;:!?()\[\]—–-]/g, " ").replace(/\s+/g, " ").trim();
function quotesOk(text: string, allowed: string[]) {
  const quotes = [...String(text).matchAll(/[“"]([^”"]{12,})[”"]/g)].map(m => norm(m[1]));
  if (!quotes.length) return true;
  const pool = allowed.map(norm);
  return quotes.every(q => pool.some(a => a.includes(q)));
}

const REST = () => `${Deno.env.get("SUPABASE_URL")}/rest/v1/scholar_notes`;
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
    console.warn("Couldn't save scholar notes:", e);
  }
}

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 80000) ?? (await guard(req, "sophia-scholars", LIMITS.content));
  if (refused) return refused;
  try {
    const body = await req.json();
    const info = bookInfo(String(body.book ?? ""));
    const chapter = Number(body.chapter);
    if (!info || !Number.isInteger(chapter) || chapter < 1 || chapter > info.chapters) return json({ error: "That chapter wasn't found." }, 400);
    const verses = await chapterVerses(info.name, chapter);
    if (!verses.length) return json({ error: "Couldn't load the chapter. Please try again." }, 502);
    const last = verses[verses.length - 1].n;

    const key = `${VERSION}:BSB:${info.name}:${chapter}`;
    const saved = await loadSaved(key);
    if (saved) return json({ notes: { ...saved.data, generated: { model: saved.model, createdAt: saved.created_at, cached: true } } });

    // Only places whose location is genuinely uncertain
    const places = (Array.isArray(body.places) ? body.places : [])
      .slice(0, 20)
      .map(p => ({ name: plain(p.name, 60), verses: (Array.isArray(p.verses) ? p.verses : []).map(Number).filter(Number.isInteger), confidence: Number(p.confidence) || 0 }))
      // Only places really named in this chapter (checked against the BSB read here)
      .filter(p => p.name && p.confidence < 500 && named(p.name, verses.map(v => v.text).join(" ")));

    byVerse.clear();
    const bsb = await getJson(`${API}/BSB/${info.usfm}/${chapter}.json`);
    const footnotes = (bsb?.chapter?.footnotes ?? [])
      .filter(f => f.reference?.chapter === chapter)
      .map(f => ({ verse: f.reference.verse, text: String(f.text).trim() }));
    const [intro, notes, henry, jfb, clarke, gill] = await Promise.all([
      getJson(`${API}/c/tyndale/books.json`).then(d => (d?.books?.find(b => b.id === info.usfm)?.introduction ?? "").slice(0, 1500)),
      commentary("tyndale", info.usfm, chapter, 4500),
      commentary("matthew-henry", info.usfm, chapter, 2500),
      commentary("jamieson-fausset-brown", info.usfm, chapter, 2500),
      commentary("adam-clarke", info.usfm, chapter, 2500),
      commentary("john-gill", info.usfm, chapter, 2000),
    ]);

    const user = `Chapter: ${info.name === "Psalms" ? "Psalm" : info.name} ${chapter} (Berean Standard Bible).

THE CHAPTER:
${verses.map(v => `${v.n} ${v.text}`).join("\n")}

BSB FOOTNOTES:
${footnotes.map(f => `v${f.verse}: ${f.text}`).join("\n") || "(none)"}

BOOK INTRODUCTION (Tyndale):
${intro || "(none)"}

STUDY NOTES (Tyndale Open Study Notes):
${notes || "(none)"}

COMMENTARY — Matthew Henry:
${henry || "(none)"}

COMMENTARY — Jamieson-Fausset-Brown:
${jfb || "(none)"}

COMMENTARY — Adam Clarke:
${clarke || "(none)"}

COMMENTARY — John Gill:
${gill || "(none)"}

MANUSCRIPT DIFFERENCES (from the footnotes; each one is a real question: include each that affects the meaning or the text of the chapter):
${footnotes.filter(f => /manuscript|LXX|Septuagint|Dead Sea|DSS|Vulgate|Syriac|BYZ|\bTR\b|\bNA\b|\bMT\b|some texts/i.test(f.text)).map(f => `v${f.verse}: ${f.text}`).join("\n") || "(none)"}

ALTERNATIVE RENDERINGS (from the footnotes; consider each, and include those where the alternative changes the meaning):
${footnotes.filter(f => /^Or\b|\bOr,|Literally|uncertain|meaning of the (?:Hebrew|Greek|Aramaic)/i.test(f.text)).map(f => `v${f.verse}: ${f.text}`).join("\n") || "(none)"}

PLACES WHOSE LOCATION IS UNCERTAIN (OpenBible.info):
${places.map(p => `${p.name} (v${p.verses.join(",")})`).join("\n") || "(none)"}

Remember: only real, documented questions; an empty list is fine.`;

    const out = await generateJson([{ role: "system", content: SYSTEM }, { role: "user", content: user }], SCHEMA, "scholars", { reasoning: "low" });

    // A second, separate review: is each candidate a genuine, documented question, or forced?
    const candidates = (out.data?.questions ?? []).slice(0, 6);
    let verdicts: boolean[] = candidates.map(() => true);
    if (candidates.length) {
      const VERIFY = {
        type: "object",
        properties: { verdicts: { type: "array", items: { type: "object", properties: { genuine: { type: "boolean" }, reason: { type: "string" } }, required: ["genuine", "reason"] } } },
        required: ["verdicts"],
      };
      const notesFor = (a, b) => {
        const t = [];
        for (let v = Math.max(1, a - 1); v <= b; v++) t.push(...(byVerse.get(v) ?? []).map(x => `v${v}: ${x.slice(0, 700)}`));
        const f = footnotes.filter(x => x.verse >= a && x.verse <= b).map(x => `footnote v${x.verse}: ${x.text}`);
        return [...f, ...t].join("\n").slice(0, 3500);
      };
      try {
        const check = await generateJson(
          [
            {
              role: "system",
              content:
                "You review proposed 'Where scholars differ' questions for a Bible app. For each, decide whether it is GENUINE: a real disagreement, alternative rendering, manuscript difference, or uncertainty that the given notes actually record, and that serious scholars recognize. It is NOT genuine if: the text plainly answers it; it is only a shade of a word's meaning (a translation alternative must change the meaning); every tradition reads it the same way; the notes don't explicitly mention different views, alternatives, or uncertainty for these verses; or it is a theological inference the notes don't raise. Be strict, but do not reject well-known debates that the notes do record. Answer in the same order.",
            },
            {
              role: "user",
              content: candidates
                .map((q, i) => `#${i + 1} (${q.kind}, vv. ${q.verseStart}-${q.verseEnd}): ${q.question}\nViews: ${(q.views ?? []).map(v => v.view).join(" | ")}\nNOTES:\n${notesFor(Number(q.verseStart) || 1, Number(q.verseEnd) || Number(q.verseStart) || 1)}`)
                .join("\n\n"),
            },
          ],
          VERIFY,
          "verify",
          { reasoning: "medium", fast: true }
        );
        const v = check.data?.verdicts ?? [];
        verdicts = candidates.map((_, i) => v[i]?.genuine !== false);
      } catch (e) {
        console.warn("Verify step failed; keeping only checked questions:", e);
      }
    }

    // Checks: nothing that isn't backed by the material
    const chapterText = verses.map(v => v.text);
    const questions = [];
    const dropped = [];
    for (const [qi, q] of candidates.entries()) {
      if (!verdicts[qi]) { dropped.push(["review: not genuine", q.question]); continue; }
      const kind = KINDS.includes(q.kind) ? q.kind : null;
      if (!kind) continue;
      let a = Math.max(1, Number(q.verseStart) || 1);
      let b = Math.min(last, Number(q.verseEnd) || a);
      if (b < a) b = a;
      if (a > last) continue;
      const feet = footnotes.filter(f => f.verse >= a && f.verse <= b);
      if (kind === "manuscript" && !feet.some(f => /manuscript|MT|LXX|Septuagint|Dead Sea|DSS|Vulgate|Syriac|some texts|NA|BYZ|TR/i.test(f.text))) { dropped.push(["no manuscript footnote", q.question, feet.map(f => f.text)]); continue; }
      // A real alternative rendering, not just a gloss
      if (kind === "translation" && !feet.some(f => /^Or\b|\bOr,|Literally|uncertain|meaning of the (?:Hebrew|Greek|Aramaic)|probably|possibly/i.test(f.text))) { dropped.push(["no alternative footnote", q.question, feet.map(f => f.text)]); continue; }
      // Interpretation and history: the notes on these very verses must record differing views or uncertainty
      if (kind === "interpretation" || kind === "history") {
        const texts = [];
        for (let v = a - 1; v <= b; v++) texts.push(...(byVerse.get(v) ?? []));
        if (!texts.some(t => DIFFER.test(t))) { dropped.push(["notes don't record differing views", q.question]); continue; }
      }
      if (kind === "place" && !places.some(p => p.verses.some(v => v >= a && v <= b))) continue;
      const views = (q.views ?? []).map(v => ({ view: String(v.view ?? "").trim(), heldBy: String(v.heldBy ?? "").trim() })).filter(v => v.view);
      if ((kind === "interpretation" || kind === "translation") && views.length < 2) continue;
      const all = [q.question, q.agreed, q.unknown, q.god, ...views.map(v => v.view)].join(" ");
      if (!quotesOk(all, chapterText)) continue;
      questions.push({
        verses: [a, b],
        kind,
        question: String(q.question ?? "").slice(0, 200),
        agreed: String(q.agreed ?? ""),
        views: views.slice(0, 4),
        unknown: String(q.unknown ?? "").trim() || undefined,
        god: String(q.god ?? "").trim() || undefined,
        source: { kind: ["footnote", "notes", "commentary", "places"].includes(q.source) ? q.source : "commentary", label: String(q.sourceLabel ?? "").slice(0, 60) },
      });
    }

    const data = { book: info.name, chapter, questions };
    await save(key, data, out.model);
    console.log("scholars", info.name, chapter, "considered", (out.data?.questions ?? []).length, "kept", questions.length, JSON.stringify(dropped).slice(0, 1500));
    return json({ notes: { ...data, generated: { model: out.model, createdAt: new Date().toISOString(), cached: false } } });
  } catch (error) {
    console.error("Scholars error:", error);
    const status = error instanceof ModelError && error.status === 429 ? 429 : 500;
    return json({ error: status === 429 ? "Sophia is busy right now. Please try again in a moment." : "Something went wrong. Please try again." }, status);
  }
});
