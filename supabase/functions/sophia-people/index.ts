// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-people: how two people in the Bible are connected, in a sentence or two, for the
// People web's hover card. Grounded in what the app sends (their profiles, any family tie, the
// events they share) and the verses naming both, which are read here (BSB). Written once per
// pair and shared (table people_links); every reference is checked as a real verse.
//
// POST { a: { id, name, title, bio }, b: { ... }, tie, verses: [{ book, chapter, verse }], events: [{ title, refs: [label] }] }
//   -> { link: { summary, refs: [{ book, chapter, verse, label }] } }

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { named, plain } from "../_shared/clean.ts";
import { generateJson, ModelError } from "../_shared/sophiaModel.ts";
import { bookInfo, chapterVerses } from "../_shared/bible.ts";

const VERSION = "p2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    summary: {
      type: "string",
      description:
        "One or two plain sentences (under 45 words): who each is in the story and how their lives connect (family, roles, what happened between them). If they only appear together in a list or one scene, say that simply.",
    },
    refs: {
      type: "array",
      description: "Up to 3 key passages for what the summary says, strongest first",
      items: {
        type: "object",
        additionalProperties: false,
        properties: { book: { type: "string" }, chapter: { type: "integer" }, verse: { type: "integer" } },
        required: ["book", "chapter", "verse"],
      },
    },
  },
  required: ["summary", "refs"],
};

const SYSTEM = `You are Sophia, the companion in the wholelicity Bible app. In the app's "People web", someone is hovering over two people from the Bible and wants to know how they are connected.

Explain it in one or two plain sentences: who they are in the story and how their lives connect (family, marriage, roles, what happened between them). Draw on what Scripture says about them, using the profiles, events and verses you're given to know exactly which people are meant (many share a name).

Be precise about what a shared verse shows. Being named in the same verse doesn't mean two people were together: one may be mentioned only as someone's relative (e.g. "Mary the mother of James"), or both may simply be listed. Say why both are named. Include relationships Scripture states even if you aren't told them (e.g. by marriage). If the connection really is slight, say so simply rather than inventing more.

Never talk about data, records, profiles or what you were given; just explain the people. Don't quote more than a few words. Cite up to three key passages.`;

const REST = () => `${Deno.env.get("SUPABASE_URL")}/rest/v1/people_links`;
const adminHeaders = () => {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  return { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
};
async function loadSaved(key: string) {
  try {
    const res = await fetch(`${REST()}?key=eq.${encodeURIComponent(key)}&select=data`, { headers: adminHeaders() });
    const rows = res.ok ? await res.json() : [];
    return rows[0]?.data ?? null;
  } catch {
    return null;
  }
}
async function save(key: string, data, model: string) {
  try {
    await fetch(REST(), { method: "POST", headers: { ...adminHeaders(), Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ key, data, model }) });
  } catch (e) {
    console.warn("Couldn't save people link:", e);
  }
}

const clip = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const short = b => (b === "Psalms" ? "Psalm" : b);
const ID = /^[a-z0-9_]{2,60}$/;

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 80000) ?? (await guard(req, "sophia-people", LIMITS.content));
  if (refused) return refused;
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const body = await req.json();
    const a = body.a ?? {};
    const b = body.b ?? {};
    if (!ID.test(a.id ?? "") || !ID.test(b.id ?? "") || a.id === b.id) return json({ error: "Two people, please." }, 400);
    const key = `${VERSION}:${[a.id, b.id].sort().join("|")}`;
    const saved = await loadSaved(key);
    if (saved) return json({ link: saved, cached: true });

    // The verses naming both, read here (so nothing sent can put words in Scripture's mouth)
    const verses = [];
    for (const v of (Array.isArray(body.verses) ? body.verses : []).slice(0, 6)) {
      const info = bookInfo(String(v.book ?? ""));
      if (!info) continue;
      const text = (await chapterVerses(info.name, Number(v.chapter))).find(x => x.n === Number(v.verse))?.text;
      if (text) verses.push(`${short(info.name)} ${v.chapter}:${v.verse}: ${text}`);
    }
    const events = (Array.isArray(body.events) ? body.events : []).slice(0, 8).map(e => `${plain(e.title, 80)}${e.refs?.length ? ` (${e.refs.slice(0, 2).map(r => plain(r, 30)).join(", ")})` : ""}`);
    const who = p => `${plain(p.name, 40)}${p.title && p.title !== p.name ? ` (${plain(p.title, 60)})` : ""}${p.bio ? `: ${plain(p.bio, 600)}` : ""}`;

    const { data, model } = await generateJson(
      [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: [
            `Person 1: ${who(a)}`,
            `Person 2: ${who(b)}`,
            body.tie ? `Family tie: ${plain(body.tie, 80)}` : "",
            events.length ? `Events they share:\n${events.join("\n")}` : "",
            verses.length ? `Verses that name both (BSB):\n${verses.join("\n")}` : "",
            `How are ${plain(a.name, 40)} and ${plain(b.name, 40)} connected?`,
          ]
            .filter(Boolean)
            .join("\n\n"),
        },
      ],
      SCHEMA,
      "people_link",
      // The main model: accuracy about who's who matters more than speed here (and each pair is written once)
      { reasoning: "low" },
    );

    // Only real passages
    const refs = [];
    for (const r of (data?.refs ?? []).slice(0, 3)) {
      const info = bookInfo(String(r.book ?? ""));
      if (!info) continue;
      const vs = await chapterVerses(info.name, r.chapter);
      if (vs.some(x => x.n === r.verse)) refs.push({ book: info.name, chapter: r.chapter, verse: r.verse, label: `${short(info.name)} ${r.chapter}:${r.verse}` });
    }
    const summary = clip(data?.summary, 400);
    if (!summary) return json({ error: "Sophia couldn't explain that one just now." }, 502);
    const link = { summary, refs };
    // Shared with everyone only when both people are really named in the verses read here
    const read = verses.join(" ");
    if (named(a.name, read) && named(b.name, read)) await save(key, link, model);
    console.log(`sophia-people ${VERSION} ${key}: ${refs.length} refs (${model})`);
    return json({ link });
  } catch (e) {
    console.error("sophia-people error:", e);
    const status = e instanceof ModelError ? (e.status === 429 ? 429 : 502) : 500;
    return json({ error: status === 429 ? "Sophia is busy right now." : "Sophia couldn't explain that just now." }, status);
  }
});
