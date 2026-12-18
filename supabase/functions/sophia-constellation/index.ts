// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-constellation: Sophia reads something a person wrote (a journal entry,
// a chat with her, a study write-up) and says which ways God reveals Himself
// it reaches toward: what they're thanking Him for, asking of Him, wrestling
// with, or needing. Only with their permission (asked in the app).
//
// POST { text, source, stars: [{ id, name }] }
//   -> { stars: string[] (up to 4, only ids from the list), tender: boolean }
//
// Nothing is stored here; the app keeps the result on the device.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { generateJson, ModelError } from "../_shared/sophiaModel.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const SCHEMA = {
  type: "object",
  properties: {
    stars: {
      type: "array",
      items: { type: "string" },
      description: "Up to 4 star ids from the list, strongest first. Empty when nothing is clearly there.",
    },
    tender: {
      type: "boolean",
      description: "True when the writing shows grief, crisis, deep pain or fear (so Sophia leads with comfort).",
    },
  },
  required: ["stars", "tender"],
};

const SYSTEM = `You are Sophia, the companion in the wholelicity Bible app. Someone has written something in the app (shared with their permission). Your task is to notice which ways God reveals Himself their words are reaching toward: what they thank Him for, ask of Him, struggle to believe about Him, or seem to need from Him.

Choose from the list of "stars" you're given (each is something true of God). Pick at most 4, strongest first, using the ids exactly as given. Only choose stars that are clearly present in what they wrote (named, or plainly implied by what they're going through). If nothing is clearly there, return an empty list. Never guess at anything sensitive that isn't written.

Set "tender" to true only if the writing shows grief, crisis, deep pain or fear.`;

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 80000) ?? (await guard(req, "sophia-constellation", LIMITS.content));
  if (refused) return refused;
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const { text, source, stars } = await req.json();
    const writing = String(text ?? "").trim().slice(0, 4000);
    const list = Array.isArray(stars) ? stars.filter(s => s && typeof s.id === "string" && typeof s.name === "string").slice(0, 300) : [];
    if (writing.length < 20 || !list.length) return json({ stars: [], tender: false });
    const allowed = new Set(list.map(s => s.id));
    const { data } = await generateJson(
      [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `Stars (id: name):\n${list.map(s => `${s.id}: ${s.name}`).join("\n")}\n\nWhat they wrote (${String(source ?? "writing")}):\n"""\n${writing}\n"""`,
        },
      ],
      SCHEMA,
      "constellation",
      { reasoning: "low", fast: true },
    );
    // Only real stars, at most four
    const picked = [...new Set((data?.stars ?? []).filter(id => allowed.has(id)))].slice(0, 4);
    return json({ stars: picked, tender: !!data?.tender });
  } catch (e) {
    console.error("sophia-constellation error:", e);
    const status = e instanceof ModelError ? (e.status === 429 ? 429 : 502) : 500;
    return json({ error: status === 429 ? "Sophia is busy right now. Try again in a moment." : "Couldn't read that just now." }, status);
  }
});
