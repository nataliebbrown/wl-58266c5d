// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-scene: a picture of the setting for a moment in TimeWalk ("Be there"): the land, its
// height and lie, the weather of the season, what grows there, what you'd hear, how far things
// are. Grounded in the place, the era and the verse (read here, BSB). It describes the setting
// only: no dialogue, no one's thoughts, no events Scripture doesn't tell, never speaking as a
// biblical person. Written once per scene and shared (table timewalk_scenes); read aloud by
// sophia-voice ({ scene }).
//
// POST { placeId, place: { name, lng, lat, type }, title, ref: { book, chapter, verse, endVerse, label }, era: { name, dates }, time, season }
//   -> { scene: { key, setting, facts: [{ label, text }] } }

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { named, plain } from "../_shared/clean.ts";
import { generateJson, ModelError } from "../_shared/sophiaModel.ts";
import { bookInfo, chapterVerses } from "../_shared/bible.ts";

const VERSION = "s1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    setting: {
      type: "string",
      description:
        "Three or four short sentences, second person, present tense (\"You stand on…\"), about 70–95 words: what you'd see, hear, feel and smell in this place at this time of day and season. The land and its lie, the weather, plants and animals, the work of the place. Setting only.",
    },
    facts: {
      type: "array",
      description: "Two or three short facts that make the place feel real (elevation or terrain, the season's weather, a distance or a crop), each a label of 1–3 words and a line under 18 words",
      items: {
        type: "object",
        additionalProperties: false,
        properties: { label: { type: "string" }, text: { type: "string" } },
        required: ["label", "text"],
      },
    },
  },
  required: ["setting", "facts"],
};

const SYSTEM = `You are Sophia, the companion in the wholelicity Bible app. In TimeWalk, someone is stepping into a moment in the Bible's story, and you set the scene: a picture of the place as it would have been.

Describe the setting only: the land and its lie (hills, valleys, height), the weather of the season and time of day, what grows and grazes there, the sounds and smells, the work people did there, how far things are. Use what is well known about the geography, climate and daily life of the region and period. Where something is uncertain, keep it general rather than inventing detail.

Never invent dialogue, never describe what anyone thinks or feels, never add events that Scripture doesn't tell, and never speak as a biblical person. Don't retell the verse; the reader sees it beside your words. Plain, vivid, calm language. No quotations.`;

const REST = () => `${Deno.env.get("SUPABASE_URL")}/rest/v1/timewalk_scenes`;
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
    console.warn("Couldn't save scene:", e);
  }
}

const clip = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const TIMES = ["dawn", "day", "dusk", "night"];
const SEASONS = ["spring", "summer", "autumn", "winter"];

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 80000) ?? (await guard(req, "sophia-scene", LIMITS.content));
  if (refused) return refused;
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const body = await req.json();
    const placeId = String(body.placeId ?? "");
    const info = bookInfo(String(body.ref?.book ?? ""));
    const chapter = Number(body.ref?.chapter);
    const verse = Number(body.ref?.verse);
    const time = TIMES.includes(body.time) ? body.time : "day";
    const season = SEASONS.includes(body.season) ? body.season : "";
    if (!/^[a-z0-9]{6,10}$/.test(placeId) || !info || !Number.isInteger(chapter) || !Number.isInteger(verse)) return json({ error: "That scene wasn't found." }, 400);
    const endVerse = Number.isInteger(Number(body.ref?.endVerse)) && body.ref.endVerse > verse ? Math.min(Number(body.ref.endVerse), verse + 8) : verse;

    // One scene per place, passage, time and season: the key is built here, not taken from the request
    const key = `${VERSION}:${placeId}:${info.name.replace(/\s+/g, "_").toLowerCase()}_${chapter}_${verse}-${endVerse}:${time}${season ? `_${season}` : ""}`;
    const saved = await loadSaved(key);
    if (saved) return json({ scene: { key, ...saved }, cached: true });

    const verses = (await chapterVerses(info.name, chapter)).filter(v => v.n >= verse && v.n <= endVerse);
    if (!verses.length) return json({ error: "That passage wasn't found." }, 400);
    const p = body.place ?? {};
    const { data, model } = await generateJson(
      [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: [
            `Era: ${plain(body.era?.name, 60)} (${plain(body.era?.dates, 60)})`,
            `Place: ${plain(p.name, 60)}${p.type ? ` (${plain(p.type, 30)})` : ""}, at ${Number(p.lat).toFixed(2)}°N, ${Number(p.lng).toFixed(2)}°E`,
            `The moment: ${plain(body.title, 140)}`,
            `${info.name} ${chapter}:${verse}${endVerse > verse ? `–${endVerse}` : ""} (BSB): ${verses.map(v => v.text).join(" ")}`,
            `Time of day: ${time}${season ? `. Season: ${season}` : ""}.`,
            "Set the scene.",
          ].join("\n"),
        },
      ],
      SCHEMA,
      "scene",
      { reasoning: "low" },
    );
    const setting = clip(data?.setting, 900).replace(/[“"][^”"]{25,}[”"]/g, ""); // no long quotations
    if (!setting) return json({ error: "Sophia couldn't set this scene just now." }, 502);
    const facts = (data?.facts ?? []).slice(0, 3).map(f => ({ label: clip(f.label, 30), text: clip(f.text, 140) })).filter(f => f.label && f.text);
    const scene = { setting, facts };
    // Shared with everyone only when the place really is in the passage (nothing sent can plant a scene)
    if (named(p.name, (await chapterVerses(info.name, chapter)).map(v => v.text).join(" "))) await save(key, scene, model);
    console.log(`sophia-scene ${key} (${model})`);
    return json({ scene: { key, ...scene } });
  } catch (e) {
    console.error("sophia-scene error:", e);
    const status = e instanceof ModelError ? (e.status === 429 ? 429 : 502) : 500;
    return json({ error: status === 429 ? "Sophia is busy right now." : "Sophia couldn't set this scene just now." }, status);
  }
});
