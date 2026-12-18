// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-exercise: makes a Learn exercise something you can do in the app.
//
// POST { lessonId, index }                         -> { plan }      the exercise as a few steps to work through
// POST { lessonId, index, step, answer, mode: "feedback" } -> { feedback }  Sophia's response to one step
//
// Only exercises that are really in the curriculum (a copy is in ../_shared/exercises.json). Each
// exercise's plan is written once and shared (table lesson_exercises); feedback is written fresh.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { generateJson, ModelError } from "../_shared/sophiaModel.ts";
import { bookInfo, chapterVerses } from "../_shared/bible.ts";
import EXERCISES from "../_shared/exercises.json" with { type: "json" };

const VERSION = "x2";
const KINDS = ["write", "table", "checklist", "passage", "choose"];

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
const str = (v, max = 2000) => String(v ?? "").trim().slice(0, max);
const strs = (v, n, max = 300) => (Array.isArray(v) ? v.map(x => str(x, max)).filter(Boolean).slice(0, n) : []);

const PLAN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    goal: { type: "string", description: "One sentence: what doing this exercise will give the learner." },
    minutes: { type: "integer", description: "A realistic estimate of the minutes it takes, in the app." },
    steps: {
      type: "array",
      description: "2 to 6 steps, in the order the instructions give them.",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string", description: "A short title, 2 to 6 words" },
          prompt: { type: "string", description: "1 to 3 sentences: exactly what to do in this step." },
          kind: { type: "string", enum: KINDS },
          placeholder: { type: "string", description: "write: a gentle starter for the text box. Otherwise empty." },
          words: { type: "integer", description: "write: the length the instructions ask for, in words (a page is about 300). 0 if none." },
          columns: { type: "array", items: { type: "string" }, description: "table: 2 to 6 short headings for the columns the learner fills in. Never the heading over the row labels. Otherwise empty." },
          rowLabels: { type: "array", items: { type: "string" }, description: "table: a label for each row when the rows are known (each word of a verse, each letter, each Gospel). Up to 30. Otherwise empty." },
          labelHeading: { type: "string", description: "table with rowLabels: the heading over the row labels (e.g. 'Hebrew word', 'Covenant', 'Book'). Otherwise empty." },
          rows: { type: "integer", description: "table without row labels: how many rows to start with (e.g. 3 prophecies, 5 words). Otherwise 0." },
          items: { type: "array", items: { type: "string" }, description: "checklist: things to do away from the screen or aloud (read aloud, listen to a sermon, recite slowly). Otherwise empty." },
          options: { type: "array", items: { type: "string" }, description: "choose: the choices the instructions offer (passages, topics). Otherwise empty." },
          refs: { type: "array", items: { type: "string" }, description: "Bible passages this step works with, as 'Book chapter:verse' or 'Book chapter:verse-verse' (e.g. 'Genesis 1:1', '1 Corinthians 11:2-16'). Empty if none." },
          hint: { type: "string", description: "One sentence of help if they get stuck, or empty." },
        },
        required: ["title", "prompt", "kind", "placeholder", "words", "columns", "rowLabels", "labelHeading", "rows", "items", "options", "refs", "hint"],
      },
    },
  },
  required: ["goal", "minutes", "steps"],
};

const PLAN_RULES = `You turn a seminary-level exercise into a few steps a learner can do inside a Bible study app, in a large window with a workspace for each step.

Step kinds:
- write: a text box for paragraphs, reflections, essays, explanations.
- table: a grid to fill in, for anything with repeated parts: parsing each word, comparing passages, charts, lists of three prophecies with their context and fulfillment, the alphabet with its names and values. Set columns, and rowLabels when the rows are known (the words of a verse in the original language, the 22 Hebrew letters, the Gospels), or rows when the learner chooses them.
- checklist: things done aloud or away from the screen: reading aloud, reciting, listening to sermons, interviews, visits. The learner ticks them off and can jot a note.
- passage: read a Bible passage shown in the app, then note what they see. Use refs.
- choose: pick one of the options the instructions give (a passage, a topic), and the later steps work with that choice.

Rules:
- Follow the instructions faithfully and in order. Do not add new tasks, and do not drop any.
- Keep 2 to 6 steps. Fold small tasks together.
- When the instructions name Bible passages, put them in refs on the step that uses them, as real references.
- Original-language words must be correct (pointed Hebrew, accented Greek). Only use them as row labels when you are certain of them.
- When the instructions point outside the app (flashcard audio, a book, a sermon, another translation), keep the task and say where it happens. Don't describe features of the app beyond these steps: a passage step shows the text in English with its Hebrew or Greek words, and the learner can ask Sophia for feedback on any step.
- In a table with row labels, the labels already fill the first column: put their heading in labelHeading, and make every column one the learner fills in. Never a column that repeats the labels.
- Row labels name real things (the words, the letters, the Gospels). When the learner supplies the rows themselves, leave rowLabels empty and set rows instead (up to 30).
- Plain, warm, clear wording. No markdown.`;

const FEEDBACK_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    feedback: { type: "string", description: "3 to 7 sentences of response, plain text, no markdown." },
  },
  required: ["feedback"],
};

const FEEDBACK_RULES = `You are Sophia, a warm, knowledgeable seminary tutor. A learner shares their work on one step of an exercise. Respond like a good tutor in office hours:
- Start with what is genuinely good or true in it, specifically.
- Gently correct anything inaccurate (grammar, parsing, history, doctrine, a misread passage), saying what is right and why. Be precise; do not invent facts, quotations or scholarly claims.
- Offer one way to go deeper or a question to sit with.
- If the answer is empty or barely started, encourage a first step instead.
- No grades, no markdown, no lists. 3 to 7 sentences.`;

async function sha(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
}

/** "1 Corinthians 11:2-16" -> a checked reference, or null */
async function checkRef(text: string) {
  const m = /^(.+?)\s+(\d+)(?::(\d+)(?:\s*[-–]\s*(\d+))?)?$/.exec(text.trim());
  if (!m) return null;
  const info = bookInfo(m[1]);
  const chapter = Number(m[2]);
  if (!info || chapter < 1 || chapter > info.chapters) return null;
  const verses = await chapterVerses(info.name, chapter).catch(() => []);
  const v = m[3] ? Number(m[3]) : null;
  if (v && !verses.some(x => x.n === v)) return null;
  const end = m[4] && v && Number(m[4]) > v ? Math.min(Number(m[4]), verses.at(-1)?.n ?? v) : null;
  const one = info.name === "Psalms" ? "Psalm" : info.name;
  return `${one} ${chapter}${v ? `:${v}${end ? `-${end}` : ""}` : ""}`;
}

async function tidy(data) {
  const steps = [];
  for (const s of (data?.steps ?? []).slice(0, 6)) {
    const kind = KINDS.includes(s.kind) ? s.kind : "write";
    const refs = [];
    for (const r of strs(s.refs, 6, 60)) {
      const ok = await checkRef(r);
      if (ok && !refs.includes(ok)) refs.push(ok);
    }
    const step = {
      title: str(s.title, 80),
      prompt: str(s.prompt, 600),
      kind,
      placeholder: str(s.placeholder, 200),
      words: Math.max(0, Math.min(3000, Number(s.words) || 0)),
      columns: strs(s.columns, 6, 60),
      rowLabels: strs(s.rowLabels, 30, 60),
      labelHeading: str(s.labelHeading, 60),
      rows: Math.max(0, Math.min(30, Number(s.rows) || 0)),
      items: strs(s.items, 10),
      options: strs(s.options, 8),
      refs,
      hint: str(s.hint, 300),
    };
    // "Letter 1", "Letter 2"… are just rows to fill in
    if (step.rowLabels.length && step.rowLabels.every(l => /^[A-Za-z ]+\s\d+$/.test(l))) {
      step.rows = step.rowLabels.length;
      step.rowLabels = [];
    }
    // A first column that only names the rows is their heading, not a column to fill in
    if (step.rowLabels.length && !step.labelHeading && step.columns.length > 2 && /^(hebrew |greek )?(word|noun|verb|book|covenant|model|topic|passage|section|location|question|statement|phrase|position|lexicon|locus|prophecy|journey|letter)s?$/i.test(step.columns[0])) {
      step.labelHeading = step.columns.shift();
    }
    // A table needs columns; a checklist items; a choice options. Otherwise it's a place to write.
    if ((kind === "table" && step.columns.length < 2) || (kind === "checklist" && !step.items.length) || (kind === "choose" && step.options.length < 2) || (kind === "passage" && !refs.length)) step.kind = "write";
    if (step.kind === "table" && !step.rowLabels.length && !step.rows) step.rows = 3;
    if (step.title && step.prompt) steps.push(step);
  }
  return { goal: str(data?.goal, 300), minutes: Math.max(5, Math.min(240, Number(data?.minutes) || 20)), steps };
}

async function savedPlan(key: string) {
  const res = await fetch(`${base()}/rest/v1/lesson_exercises?key=eq.${encodeURIComponent(key)}&select=data`, { headers: admin() });
  const rows = res.ok ? await res.json() : [];
  return rows[0]?.data ?? null;
}

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 80000) ?? (await guard(req, "sophia-exercise", LIMITS.content));
  if (refused) return refused;
  try {
    const body = await req.json();
    const lessonId = str(body.lessonId, 100);
    const index = Number(body.index);
    const lesson = EXERCISES[lessonId];
    const ex = lesson?.exercises?.[index];
    if (!ex) return json({ error: "That exercise wasn't found." }, 404);
    const key = `${VERSION}:${lessonId}:${index}:${await sha(ex.instructions)}`;
    const exercise = `Lesson: ${lesson.lesson}\nExercise: ${ex.title} (${ex.type})\nInstructions: ${ex.instructions}`;

    if (body.mode === "feedback") {
      const plan = await savedPlan(key);
      const step = plan?.steps?.[Number(body.step)];
      if (!step) return json({ error: "That step wasn't found." }, 404);
      const answer = str(body.answer, 8000);
      // At their depth: a seminary student gets a rigorous tutor; someone newer, a gentler one
      const depthNote = { academic: "\n- They are a seminary student: be rigorous. Hold them to precise terms, correct parsing and fair use of sources, as a demanding but kind professor would.", plain: "\n- They are new to this: keep it simple and encouraging, and explain any technical term you use." }[String(body.depth)] ?? "";
      const { data } = await generateJson(
        [
          { role: "system", content: FEEDBACK_RULES + depthNote },
          { role: "user", content: `${exercise}\n\nThe step: ${step.title}. ${step.prompt}\n\nThe learner's work:\n${answer || "(nothing yet)"}` },
        ],
        FEEDBACK_SCHEMA,
        "feedback",
        { reasoning: "medium" }
      );
      const feedback = str(data?.feedback, 3000);
      if (!feedback) return json({ error: "Sophia couldn't respond just now. Please try again." }, 502);
      return json({ feedback });
    }

    const cached = await savedPlan(key);
    if (cached) return json({ plan: cached, cached: true });

    const { data, model } = await generateJson(
      [
        { role: "system", content: PLAN_RULES },
        { role: "user", content: `${exercise}\n\nTurn it into steps.` },
      ],
      PLAN_SCHEMA,
      "plan",
      { reasoning: "medium" }
    );
    const plan = await tidy(data);
    if (plan.steps.length < 1) return json({ error: "Couldn't set up this exercise. Please try again." }, 502);

    const ins = await fetch(`${base()}/rest/v1/lesson_exercises`, {
      method: "POST",
      headers: { ...admin(), "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ key, data: plan, model }),
    });
    if (!ins.ok) console.error("Couldn't save the plan:", ins.status, (await ins.text()).slice(0, 300));
    return json({ plan, cached: false });
  } catch (e) {
    console.error("Exercise error:", e);
    const status = e instanceof ModelError ? (e.status === 429 ? 429 : 502) : 500;
    return json({ error: status === 429 ? "Sophia is busy right now. Please try again in a moment." : "Something went wrong. Please try again." }, status);
  }
});
