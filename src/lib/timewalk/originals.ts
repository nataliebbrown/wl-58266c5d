// ============ Names in the original languages, and objects to hold in 3D ============
//
// Names: the Hebrew, Aramaic or Greek, a sound-out, and what it means. Heard with the device's own
// Hebrew or Greek voice when it has one, labeled as modern pronunciation (no recording of ancient
// pronunciation exists). DRAFT until reviewed.
//
// Objects: 3D scans shown in Sketchfab's viewer, only those whose licence allows commercial use
// (checked on each model's page), each credited as its licence requires. On a phone, Sketchfab's own
// page can place the object in your room (AR).

import type { BibleReference } from '@/lib/bibleApi';

export interface OriginalName {
  id: string;
  eraIds: string[];
  english: string;
  original: string;
  lang: 'he' | 'arc' | 'el';
  translit: string;
  /** How to say it, in plain syllables (stressed syllable in capitals) */
  sayIt: string;
  meaning: string;
  ref: { label: string; ref: BibleReference };
  reviewed: boolean;
}

const r = (label: string, book: string, chapter: number, verse: number) => ({ label, ref: { book, chapter, verse } });

export const ORIGINAL_NAMES: OriginalName[] = [
  { id: 'abraham', eraIds: ['patriarchs'], english: 'Abraham', original: 'אַבְרָהָם', lang: 'he', translit: 'Avraham', sayIt: 'av-rah-HAHM', meaning: '“Father of a multitude” (renamed from Abram, “exalted father”)', ref: r('Genesis 17:5', 'Genesis', 17, 5), reviewed: false },
  { id: 'isaac', eraIds: ['patriarchs'], english: 'Isaac', original: 'יִצְחָק', lang: 'he', translit: 'Yitzchak', sayIt: 'yitz-HAHK', meaning: '“He laughs”', ref: r('Genesis 21:6', 'Genesis', 21, 6), reviewed: false },
  { id: 'israel', eraIds: ['patriarchs'], english: 'Israel', original: 'יִשְׂרָאֵל', lang: 'he', translit: 'Yisra’el', sayIt: 'yis-rah-EL', meaning: '“He strives with God” (Jacob’s new name)', ref: r('Genesis 32:28', 'Genesis', 32, 28), reviewed: false },
  { id: 'moses', eraIds: ['exodus'], english: 'Moses', original: 'מֹשֶׁה', lang: 'he', translit: 'Moshe', sayIt: 'moh-SHEH', meaning: '“Drawn out” (of the water)', ref: r('Exodus 2:10', 'Exodus', 2, 10), reviewed: false },
  { id: 'yhwh', eraIds: ['exodus'], english: 'I AM WHO I AM', original: 'אֶהְיֶה אֲשֶׁר אֶהְיֶה', lang: 'he', translit: 'Ehyeh asher ehyeh', sayIt: 'eh-YEH ah-SHER eh-YEH', meaning: 'God’s answer when Moses asks His name', ref: r('Exodus 3:14', 'Exodus', 3, 14), reviewed: false },
  { id: 'joshua', eraIds: ['conquest'], english: 'Joshua', original: 'יְהוֹשֻׁעַ', lang: 'he', translit: 'Yehoshua', sayIt: 'yeh-ho-SHOO-ah', meaning: '“The LORD saves”: the same name as Jesus', ref: r('Numbers 13:16', 'Numbers', 13, 16), reviewed: false },
  { id: 'david', eraIds: ['united'], english: 'David', original: 'דָּוִד', lang: 'he', translit: 'Dawid', sayIt: 'dah-VEED', meaning: 'Probably “beloved”', ref: r('1 Samuel 16:13', '1 Samuel', 16, 13), reviewed: false },
  { id: 'jerusalem', eraIds: ['united', 'judah', 'return'], english: 'Jerusalem', original: 'יְרוּשָׁלַיִם', lang: 'he', translit: 'Yerushalayim', sayIt: 'yeh-roo-shah-LAH-yim', meaning: 'Often understood as “foundation of peace” (shalom)', ref: r('2 Samuel 5:6', '2 Samuel', 5, 6), reviewed: false },
  { id: 'elijah', eraIds: ['divided'], english: 'Elijah', original: 'אֵלִיָּהוּ', lang: 'he', translit: 'Eliyahu', sayIt: 'eh-lee-YAH-hoo', meaning: '“My God is the LORD”: his whole message in his name', ref: r('1 Kings 18:39', '1 Kings', 18, 39), reviewed: false },
  { id: 'immanuel', eraIds: ['judah', 'jesus'], english: 'Immanuel', original: 'עִמָּנוּ אֵל', lang: 'he', translit: 'Immanu El', sayIt: 'ee-mah-NOO EL', meaning: '“God with us”', ref: r('Isaiah 7:14', 'Isaiah', 7, 14), reviewed: false },
  { id: 'bethlehem', eraIds: ['jesus'], english: 'Bethlehem', original: 'בֵּית לֶחֶם', lang: 'he', translit: 'Beit Lechem', sayIt: 'bayt LEH-khem', meaning: '“House of bread”', ref: r('Micah 5:2', 'Micah', 5, 2), reviewed: false },
  { id: 'yeshua', eraIds: ['jesus'], english: 'Jesus', original: 'יֵשׁוּעַ', lang: 'he', translit: 'Yeshua', sayIt: 'yeh-SHOO-ah', meaning: '“The LORD saves”: “for he will save his people from their sins”', ref: r('Matthew 1:21', 'Matthew', 1, 21), reviewed: false },
  { id: 'golgotha', eraIds: ['jesus'], english: 'Golgotha', original: 'גָּלְגַּלְתָּא', lang: 'arc', translit: 'Gulgalta', sayIt: 'gool-GAHL-tah', meaning: '“Place of a skull” (Aramaic)', ref: r('John 19:17', 'John', 19, 17), reviewed: false },
  { id: 'abba', eraIds: ['jesus'], english: 'Abba', original: 'אַבָּא', lang: 'arc', translit: 'Abba', sayIt: 'AH-bah', meaning: '“Father”: Jesus’ own word in Gethsemane', ref: r('Mark 14:36', 'Mark', 14, 36), reviewed: false },
  { id: 'christos', eraIds: ['jesus', 'church'], english: 'Christ', original: 'Χριστός', lang: 'el', translit: 'Christos', sayIt: 'khree-STOS', meaning: '“Anointed one”: the Greek for Messiah', ref: r('Matthew 16:16', 'Matthew', 16, 16), reviewed: false },
  { id: 'ekklesia', eraIds: ['church'], english: 'Church', original: 'ἐκκλησία', lang: 'el', translit: 'ekklēsia', sayIt: 'ek-klay-SEE-ah', meaning: '“An assembly”, those called out to gather', ref: r('Matthew 16:18', 'Matthew', 16, 18), reviewed: false },
  { id: 'maranatha', eraIds: ['church', 'revelation'], english: 'Maranatha', original: 'מָרַנָא תָא', lang: 'arc', translit: 'Marana tha', sayIt: 'mah-rah-NAH TAH', meaning: '“Our Lord, come!” (Aramaic, kept in Greek letters)', ref: r('1 Corinthians 16:22', '1 Corinthians', 16, 22), reviewed: false },
];

export const namesFor = (eraId: string, preview: boolean) => ORIGINAL_NAMES.filter(n => n.eraIds.includes(eraId) && (preview || n.reviewed));

/** The device's voice for a language (Aramaic is read with the Hebrew voice: same letters) */
export function voiceFor(lang: OriginalName['lang']): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const want = lang === 'el' ? 'el' : 'he';
  return window.speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(want)) ?? null;
}

export function sayName(n: OriginalName) {
  const v = voiceFor(n.lang);
  if (!v) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(n.original);
  u.voice = v;
  u.lang = v.lang;
  u.rate = 0.75;
  window.speechSynthesis.speak(u);
  return true;
}

// ---- Objects to hold, in 3D ----

export interface Artifact3D {
  id: string;
  eraIds: string[];
  title: string;
  what: string;
  sketchfabId: string;
  /** The model's own title on Sketchfab, for the credit */
  modelTitle: string;
  author: string;
  license: string;
  licenseUrl: string;
  refs: { label: string; ref: BibleReference }[];
  reviewed: boolean;
}

export const ARTIFACTS_3D: Artifact3D[] = [
  {
    id: 'prutah',
    eraIds: ['between', 'jesus'],
    title: 'A prutah of Alexander Jannaeus',
    what: 'The smallest bronze coin in Judea, struck from about 100 BC and still in use in Jesus’ day; most likely the kind of “two small copper coins” the widow gave.',
    sketchfabId: 'c9c915110dac4caeb5326e5d8b91dcc8',
    modelTitle: 'Alexander Jannaeus prutah',
    author: 'Mewbimin',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    refs: [r('Mark 12:42', 'Mark', 12, 42), r('Luke 21:2', 'Luke', 21, 2)],
    reviewed: false,
  },
];

export const artifactsFor = (eraId: string, preview: boolean) => ARTIFACTS_3D.filter(a => a.eraIds.includes(eraId) && (preview || a.reviewed));
