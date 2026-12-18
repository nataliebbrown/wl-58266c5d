// @ts-nocheck - Deno runtime file
// ============ Details the app sends, made safe to show the model ============
//
// Some functions get helpful details from the app (place names, word glosses, people's bios).
// Anyone could send anything there, and results are shared with every user, so they're reduced to
// plain words, and names are kept only if they really appear in the BSB passage (read here).

/** Letters, numbers and ordinary punctuation only, trimmed to a length */
export const plain = (v: unknown, max: number): string =>
  String(v ?? "")
    .normalize("NFKC")
    .replace(/[^\p{L}\p{M}\p{N}\s.,;:'’()\-–]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/** Does this name (or a real word of it) appear in the text? */
export function named(name: unknown, text: string): boolean {
  const lower = text.toLowerCase();
  const words = plain(name, 60).toLowerCase().split(/[\s,()-]+/).filter(w => w.length >= 3 && !["the", "of", "and", "river", "sea", "mount", "valley", "city", "land"].includes(w));
  return words.some(w => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(lower));
}

/** A Bible reference like "John 3:16" or "1 Cor 13:4-7", nothing else */
export const isRef = (v: unknown) => /^[1-3]?\s?[A-Za-z][A-Za-z .]{1,24}\s\d{1,3}(:\d{1,3}([-–]\d{1,3})?)?$/.test(String(v ?? "").trim());
