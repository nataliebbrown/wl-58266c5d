// Sophia's replies are signed by chat-sophia, so the voice function reads aloud only words she
// really said (never arbitrary text sent to it). The key never leaves the server.

const keyBytes = () => new TextEncoder().encode(Deno.env.get("SOPHIA_REPLY_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");

export async function signReply(text: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", keyBytes(), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text.trim()));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function replyIsSophias(text: string, sig: string): Promise<boolean> {
  if (!/^[0-9a-f]{64}$/.test(sig)) return false;
  const expected = await signReply(text);
  // Compare without leaking where they differ
  let diff = 0;
  for (let i = 0; i < 64; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}
