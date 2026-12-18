// @ts-nocheck - Deno runtime file
// ============ Keeping Sophia's functions from being misused ============
//
// Every function is public (people use the app without signing in), so each request is counted:
// per person per minute, per person per day, and in total per day, so no one can run up the bill.
// A person is a one-way scramble of their internet address (never the address itself).
// Counts live in public.sophia_usage (supabase/migrations/20261218_sophia_usage.sql). If that
// table isn't there yet, requests are allowed and it's logged.

export interface Limits {
  perMinute: number;
  perDay: number;
  /** Everyone together, per day */
  totalPerDay: number;
}

export const LIMITS = {
  chat: { perMinute: 20, perDay: 400, totalPerDay: 20000 },
  content: { perMinute: 30, perDay: 600, totalPerDay: 20000 },
  voice: { perMinute: 60, perDay: 1500, totalPerDay: 10000 },
  trial: { perMinute: 3, perDay: 5, totalPerDay: 50 },
} satisfies Record<string, Limits>;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function who(req: Request): Promise<string> {
  const ip = (req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown").trim();
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`wl:${ip}`));
  return [...new Uint8Array(bytes)].slice(0, 12).map(b => b.toString(16).padStart(2, "0")).join("");
}

let warned = false;

/** A Response to send back if they're over a limit, otherwise null */
export async function guard(req: Request, fn: string, limits: Limits): Promise<Response | null> {
  if (req.method === "OPTIONS") return null;
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return null;
  try {
    const person = await who(req);
    const res = await fetch(`${url}/rest/v1/rpc/sophia_allow`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        p_keys: [`${fn}:${person}:m`, `${fn}:${person}:d`, `${fn}:all:d`],
        p_seconds: [60, 86400, 86400],
        p_limits: [limits.perMinute, limits.perDay, limits.totalPerDay],
      }),
    });
    if (!res.ok) {
      if (!warned) console.warn("guard: usage table unavailable, allowing", res.status, await res.text().catch(() => ""));
      warned = true;
      return null;
    }
    if ((await res.json()) === false)
      return new Response(JSON.stringify({ error: "Sophia needs a short rest. Please try again in a little while." }), {
        status: 429,
        headers: { ...cors, "Content-Type": "application/json", "Retry-After": "60" },
      });
    return null;
  } catch (e) {
    console.warn("guard: check failed, allowing", e);
    return null;
  }
}

/** Refuse bodies that are far bigger than the app ever sends */
export function tooBig(req: Request, maxBytes: number): Response | null {
  const n = Number(req.headers.get("content-length") ?? 0);
  if (n > maxBytes)
    return new Response(JSON.stringify({ error: "That's more than Sophia can take in at once." }), {
      status: 413,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  return null;
}
