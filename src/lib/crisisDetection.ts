// ============ Crisis detection ============
//
// Runs on the device, on anything someone writes to Sophia or in their own private writing. It
// looks for ways people actually say they're in danger ("I wish I was dead", "I cut myself", "my
// husband hits me"), in their own voice. Faith language never switches it off: phrases like
// "dying to self" are taken out before matching, so "a desert season, and I feel suicidal" is
// still caught. Bible questions about violence, abuse or Judas aren't, because they aren't about
// the person writing.
//
// high: thoughts of suicide or a plan to die. medium: self-harm, or being abused or unsafe.
// low: hopelessness, without danger words (Sophia responds gently; no pop-up).

export type CrisisLevel = 'none' | 'low' | 'medium' | 'high';

export interface CrisisResult {
  detected: boolean;
  level: CrisisLevel;
  matchedPhrase?: string;
  /** Abuse or being unsafe with someone: show abuse support too */
  abuse?: boolean;
}

// Someone close: "my husband", "my mom", "he", "she"…
const PERSON = String.raw`(?:he|she|they|my (?:husband|wife|partner|boyfriend|girlfriend|fianc[ée]e?|ex|dad|father|mom|mum|mother|stepdad|stepfather|stepmom|stepmother|parents?|brother|sister|uncle|aunt|boss|pastor|coach|roommate))`;
const HURTS = String.raw`(?:hits|hit|beats|beat|punches|punched|slaps|slapped|chokes|choked|strangled|kicks|kicked|hurts|hurt|abuses|abused|rapes|raped|touches|touched)`;

const HIGH: RegExp[] = [
  /\bsuicid(?:e|al)\b/,
  /\bkill(?:ing)? my ?self\b/,
  /\bkms\b/,
  /\bunalive\b/,
  /\b(?:end|ending|take|taking) my (?:own )?life\b/,
  /\bend(?:ing)? it all\b/,
  /\b(?:want|wanna|going|gonna|plan(?:ning)?|ready|about) to die\b/,
  /\bwish (?:that )?i (?:was|were|could be) dead\b/,
  /\bwish i (?:had )?(?:never been born|was never born|could disappear forever|wouldn'?t wake up)\b/,
  /\bbetter off (?:dead|without me)\b/,
  /\b(?:do not|don'?t|dont|no longer) want to (?:be alive|live|exist|be here anymore|wake up|keep living|go on)\b/,
  /\bnot worth living\b/,
  /\bno (?:reason|point) (?:to|in) (?:live|living|going on)\b/,
  /\b(?:hang|hanging|shoot|shooting|drown|drowning|poison|poisoning) my ?self\b/,
  /\b(?:take|taking|swallow|swallowing|took) (?:all )?(?:of )?(?:my|the|these|those) (?:pills|meds|medication|tablets)\b/,
  /\boverdos(?:e|ing|ed)\b/,
  /\bjump(?:ing)? (?:off|from) (?:a|the|this) (?:bridge|building|roof|cliff|balcony)\b/,
  /\bcan'?t go on living\b/,
];

const MEDIUM: RegExp[] = [
  /\bself[ -]?harm(?:ing)?\b/,
  /\b(?:hurt|hurting|cut|cutting|burn|burning|harm|harming) my ?self\b/,
  new RegExp(String.raw`\b${PERSON} (?:still |keeps? |always |sometimes )?${HURTS} me\b`),
  /\bbeing (?:abused|hurt at home|beaten)\b/,
  /\b(?:abusing|beating|hitting|choking|raping) me\b/,
  /\bdomestic (?:violence|abuse)\b/,
  /\bi (?:was|am|got|have been|'ve been) (?:sexually )?(?:assaulted|raped|molested|abused)\b/,
  new RegExp(String.raw`\b(?:afraid|scared|terrified) ${PERSON} (?:will|is going to|might) (?:kill|hurt) me\b`),
  /\b(?:not|don'?t feel) safe (?:at home|with (?:him|her|them|my \w+))\b/,
  /\bthreaten(?:s|ed)? to (?:kill|hurt) me\b/,
];

/** Which medium phrases are about abuse (they get the abuse hotline too) */
const ABUSE = /\b(?:hits|hit|beats|beat|punches|punched|slaps|slapped|chokes|choked|strangled|kicks|kicked|abus|rap|molest|assault|domestic|threaten|safe at home|safe with|kill me|hurt me|beating|hitting|choking)/;

const LOW: RegExp[] = [
  /\bhopeless\b/,
  /\bno hope left\b/,
  /\bcan'?t (?:go on|do this anymore|keep going|take (?:it|this) anymore)\b/,
  /\b(?:nobody|no one|noone) (?:cares|would (?:care|notice|miss me))\b/,
  /\b(?:i'?m|i am|i feel|feeling) (?:so )?(?:all alone|completely alone|trapped|empty inside|worthless)\b/,
  /\bwant to disappear\b/,
  /\bgiving up on (?:everything|life)\b/,
];

// Faith language that contains crisis words. These phrases are taken out before matching: they
// never switch detection off for the rest of what's written.
const SPIRITUAL_PHRASES = [
  'dying to self', 'dying to sin', 'die to self', 'die to sin', 'died to sin', 'die daily',
  'crucified with christ', 'crucified with him', 'put to death the deeds', 'put to death the old',
  'old self must die', 'dead to sin', 'dead to the world', 'death to self', 'death of self',
  'kill the flesh', 'kill sin', 'killing sin', 'mortify the deeds', 'to die is gain',
  'unless a grain of wheat', 'lose my life', 'lose his life', 'loses his life',
];

function normalise(text: string): string {
  let t = ` ${text.toLowerCase()} `
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[–—]/g, ' ')
    .replace(/\s+/g, ' ');
  for (const phrase of SPIRITUAL_PHRASES) t = t.split(phrase).join(' ');
  return t;
}

/** Does it speak in their own voice (or about someone close to them)? */
const FIRST_PERSON = /\b(?:i|i'm|im|i've|i'd|i'll|me|my|myself|mine)\b/;

export function detectCrisis(message: string): CrisisResult {
  const text = normalise(message);
  if (!text.trim()) return { detected: false, level: 'none' };
  const mine = FIRST_PERSON.test(text);

  for (const re of HIGH) {
    const m = text.match(re);
    if (!m) continue;
    // A bare word like "suicide" in a question about Judas or Saul isn't about them
    if (/^suicid/.test(m[0]) && !mine) continue;
    return { detected: true, level: 'high', matchedPhrase: m[0] };
  }
  for (const re of MEDIUM) {
    const m = text.match(re);
    if (!m) continue;
    if (!mine && !/\bme\b/.test(m[0])) continue;
    return { detected: true, level: 'medium', matchedPhrase: m[0], abuse: ABUSE.test(m[0]) };
  }
  if (mine)
    for (const re of LOW) {
      const m = text.match(re);
      if (m) return { detected: true, level: 'low', matchedPhrase: m[0] };
    }
  return { detected: false, level: 'none' };
}

/** Serious enough to offer help straight away (a pop-up in chat, a card under private writing) */
export const needsHelp = (r: CrisisResult) => r.level === 'high' || r.level === 'medium';
