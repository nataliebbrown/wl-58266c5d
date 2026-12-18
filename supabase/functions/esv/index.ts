// @ts-nocheck - Deno runtime file
// ============ The ESV, fetched here so its key never reaches anyone's browser ============
//
// POST { kind: "text", q }    a passage (q is a reference, e.g. "John 3:1-21")
// POST { kind: "search", q }  a word search (q is a few words)
// The key is the ESV_API_KEY secret (Supabase → Edge Functions → Secrets). The ESV's terms are
// non-commercial: a Crossway licence is needed before a paid launch.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { guard, tooBig } from "../_shared/guard.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

// Reading a chapter can fetch a few passages at once, so a little more room than Sophia's functions
const LIMITS = { perMinute: 90, perDay: 2000, totalPerDay: 4500 };

const TEXT = "https://api.esv.org/v3/passage/text/";
const SEARCH = "https://api.esv.org/v3/passage/search/";
const TEXT_OPTIONS = "include-passage-references=true&include-verse-numbers=true&include-footnotes=false&include-headings=true&include-short-copyright=true";

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const refused = tooBig(req, 2000) ?? (await guard(req, "esv", LIMITS));
  if (refused) return refused;
  const key = Deno.env.get("ESV_API_KEY");
  if (!key) return json({ error: "The ESV isn't set up." }, 503);
  try {
    const body = await req.json();
    const q = String(body?.q ?? "").trim();
    if (body?.kind === "search") {
      if (!q || q.length > 100) return json({ error: "Search for a few words." }, 400);
      const res = await fetch(`${SEARCH}?q=${encodeURIComponent(q)}&page-size=10`, { headers: { Authorization: `Token ${key}` } });
      return json(res.ok ? await res.json() : { results: [] }, res.ok ? 200 : 502);
    }
    // A reference only: letters, numbers, spaces and the marks references use
    if (!q || q.length > 60 || !/^[1-3]?\s?[A-Za-z][A-Za-z .]*(\s\d{1,3}([:.]\d{1,3})?([-–]\d{1,3}([:.]\d{1,3})?)?)?$/.test(q)) return json({ error: "That isn't a passage." }, 400);
    const res = await fetch(`${TEXT}?q=${encodeURIComponent(q)}&${TEXT_OPTIONS}`, { headers: { Authorization: `Token ${key}` } });
    if (!res.ok) return json({ error: `ESV ${res.status}` }, res.status === 429 ? 429 : 502);
    return new Response(await res.text(), { headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" } });
  } catch (e) {
    console.error("esv error:", e);
    return json({ error: "Couldn't reach the ESV." }, 502);
  }
});
