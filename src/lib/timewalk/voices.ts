// ============ Voices from outside the Bible ============
//
// Ancient inscriptions and historians that name the same people, places and events as Scripture.
// Quotations come from public-domain translations where there is one (Breasted 1906, Luckenbill
// 1924, Rogers 1912, Whiston's Josephus 1737, Church & Brodribb's Tacitus 1876, Melmoth/Bosanquet's
// Pliny 1915); where only modern translations exist, just the key words are quoted, with a plain
// description. Each links to its Archaeology card (findId) when there is one, for the photo.
//
// DRAFT until reviewed (docs/timewalk-review.md); hidden from users unless previewing drafts.

import type { BibleReference } from '@/lib/bibleApi';

export interface OutsideVoice {
  id: string;
  eraId: string;
  /** What it is, e.g. "The Merneptah Stele" */
  source: string;
  /** When it was written (approximate) */
  date: string;
  /** Its words (a public-domain translation, or just the key words) */
  quote: string;
  /** Whose translation, or "Key words" for a short phrase from a modern rendering */
  translation: string;
  /** Why it matters, plainly */
  note: string;
  refs: { label: string; ref: BibleReference }[];
  /** The Archaeology card with its photo, if there is one */
  findId?: string;
  reviewed: boolean;
}

const ref = (label: string, book: string, chapter: number, verse?: number): { label: string; ref: BibleReference } => ({ label, ref: { book, chapter, ...(verse ? { verse } : {}) } });

export const OUTSIDE_VOICES: OutsideVoice[] = [
  {
    id: 'mari-nahur',
    eraId: 'patriarchs',
    source: 'The Mari letters',
    date: 'c. 1800–1750 BC',
    quote: 'Harran · Nahur',
    translation: 'Place names in the letters',
    note: 'No inscription outside the Bible names Abraham, but the world of Genesis is well attested: thousands of tablets from Mari on the Euphrates mention the towns of Harran and Nahur, the region where Abraham’s family settled (compare “Nahor’s hometown”).', // BSB: Genesis 24:10
    refs: [ref('Genesis 11:31', 'Genesis', 11, 31), ref('Genesis 24:10', 'Genesis', 24, 10)],
    reviewed: true,
  },
  {
    id: 'merneptah',
    eraId: 'conquest',
    source: 'The Merneptah Stele',
    date: 'c. 1208 BC',
    quote: 'Israel is desolated, his seed is not.',
    translation: 'J. H. Breasted, Ancient Records of Egypt (1906)',
    note: 'Pharaoh Merneptah boasts of a campaign in Canaan. It is the oldest known mention of Israel outside the Bible, already a people in the land.',
    refs: [ref('Judges 1:27', 'Judges', 1, 27)],
    findId: 'merneptah-stele',
    reviewed: true,
  },
  {
    id: 'tel-dan',
    eraId: 'divided',
    source: 'The Tel Dan Stele',
    date: 'c. 840 BC',
    quote: '“the House of David”',
    translation: 'Key words (Aramaic bytdwd)',
    note: 'An Aramean king, likely Hazael, boasts of defeating the king of Israel and a king of “the House of David”. It is the earliest known mention of David outside the Bible, about 150 years after his reign.',
    refs: [ref('2 Kings 8:28', '2 Kings', 8, 28), ref('2 Kings 10:32', '2 Kings', 10, 32)],
    findId: 'tel-dan-stele',
    reviewed: true,
  },
  {
    id: 'mesha',
    eraId: 'divided',
    source: 'The Mesha Stele (Moabite Stone)',
    date: 'c. 840 BC',
    quote: 'Omri was king of Israel, and he oppressed Moab many days, for Chemosh was angry with his land.',
    translation: 'Nineteenth-century translation (public domain)',
    note: 'King Mesha of Moab tells, from his side, of throwing off Israel’s rule. The same revolt is told in 2 Kings 3. The stone also names Israel’s God, YHWH.',
    refs: [ref('2 Kings 3:4–5', '2 Kings', 3, 4)],
    findId: 'mesha-stele',
    reviewed: true,
  },
  {
    id: 'black-obelisk',
    eraId: 'divided',
    source: 'The Black Obelisk of Shalmaneser III',
    date: 'c. 841 BC',
    quote: 'Tribute of Jehu, son of Omri.',
    translation: 'Caption over the second panel',
    note: 'An Assyrian monument shows a king bowing before Shalmaneser, the only known picture of an Israelite king. Jehu is called “son of Omri”, meaning of the land Omri ruled.',
    refs: [ref('2 Kings 9:2', '2 Kings', 9, 2), ref('2 Kings 10:31–32', '2 Kings', 10, 31)],
    findId: 'black-obelisk',
    reviewed: true,
  },
  {
    id: 'siloam',
    eraId: 'judah',
    source: 'The Siloam Inscription',
    date: 'c. 700 BC',
    quote: 'And the water flowed from the spring to the pool, twelve hundred cubits.',
    translation: 'Nineteenth-century translation (public domain)',
    note: 'Carved inside the tunnel Hezekiah’s workers cut beneath Jerusalem, it describes the two teams of diggers meeting, axe against axe. You can still walk through the tunnel today.',
    refs: [ref('2 Kings 20:20', '2 Kings', 20, 20), ref('2 Chronicles 32:30', '2 Chronicles', 32, 30)],
    findId: 'siloam-inscription',
    reviewed: true,
  },
  {
    id: 'sennacherib',
    eraId: 'judah',
    source: 'Sennacherib’s Prism',
    date: 'c. 690 BC',
    quote: 'As for Hezekiah the Jew… himself, like a caged bird, I shut up in Jerusalem, his royal city.',
    translation: 'D. D. Luckenbill, The Annals of Sennacherib (1924)',
    note: 'The Assyrian king lists the cities of Judah he took, and Hezekiah’s tribute, but claims no capture of Jerusalem. Scripture tells why he went home.',
    refs: [ref('2 Kings 18:13–14', '2 Kings', 18, 13), ref('2 Kings 19:35–36', '2 Kings', 19, 35)],
    findId: 'sennacherib-prism',
    reviewed: true,
  },
  {
    id: 'ketef-hinnom',
    eraId: 'judah',
    source: 'The Ketef Hinnom amulets',
    date: 'c. 600 BC',
    quote: 'May YHWH bless you and keep you; may YHWH make his face shine upon you, and give you peace.',
    translation: 'The blessing as it reads (compare Numbers 6:24–26)',
    note: 'Two tiny silver scrolls found in a burial cave outside Jerusalem carry the priestly blessing: the oldest known copy of words from the Bible, from before the exile.',
    refs: [ref('Numbers 6:24–26', 'Numbers', 6, 24)],
    findId: 'ketef-hinnom',
    reviewed: true,
  },
  {
    id: 'lachish-letters',
    eraId: 'judah',
    source: 'The Lachish Letters',
    date: 'c. 588 BC',
    quote: '“we are watching for the signals of Lachish… for we cannot see Azekah”',
    translation: 'Key words (Letter 4, Hebrew ostracon)',
    note: 'Notes scratched on pottery by an officer as Babylon closed in. Jeremiah names Lachish and Azekah as the last fortified cities of Judah left standing.',
    refs: [ref('Jeremiah 34:7', 'Jeremiah', 34, 7)],
    findId: 'lachish-letters',
    reviewed: true,
  },
  {
    id: 'babylonian-chronicle',
    eraId: 'exile',
    source: 'The Babylonian Chronicle',
    date: 'Events of 597 BC',
    quote: '“seized the city and captured the king”',
    translation: 'Key words (Chronicle 5)',
    note: 'A Babylonian record of Nebuchadnezzar’s seventh year says he besieged “the city of Judah”, took it on the second day of Adar (March 597 BC), captured its king, and appointed a king of his own choice.',
    refs: [ref('2 Kings 24:10–17', '2 Kings', 24, 10)],
    findId: 'babylonian-chronicle',
    reviewed: true,
  },
  {
    id: 'jehoiachin',
    eraId: 'exile',
    source: 'The Jehoiachin ration tablets',
    date: 'c. 592 BC',
    quote: '“Ya’ukinu, king of the land of Yahudu”',
    translation: 'Key words (Babylonian ration lists)',
    note: 'Lists of oil rations from Nebuchadnezzar’s palace include Judah’s exiled king and his sons, just as 2 Kings says the king of Babylon provided for him.',
    refs: [ref('2 Kings 25:27–30', '2 Kings', 25, 27)],
    findId: 'jehoiachin-tablets',
    reviewed: true,
  },
  {
    id: 'cyrus',
    eraId: 'return',
    source: 'The Cyrus Cylinder',
    date: 'c. 539 BC',
    quote: 'I gathered together all their inhabitants and restored their dwellings.',
    translation: 'R. W. Rogers, Cuneiform Parallels to the Old Testament (1912)',
    note: 'Cyrus describes letting peoples Babylon had deported go home and restore their sanctuaries. It doesn’t name the Jews, but it shows the policy behind his decree in Ezra 1.',
    refs: [ref('Ezra 1:1–4', 'Ezra', 1, 1), ref('Isaiah 45:1', 'Isaiah', 45, 1)],
    findId: 'cyrus-cylinder',
    reviewed: true,
  },
  {
    id: 'josephus-john',
    eraId: 'jesus',
    source: 'Josephus, Antiquities of the Jews 18.5.2',
    date: 'c. AD 93',
    quote: 'John, that was called the Baptist… was a good man, and commanded the Jews to exercise virtue.',
    translation: 'William Whiston (1737)',
    note: 'The Jewish historian tells of Herod Antipas imprisoning John at the fortress of Machaerus and putting him to death.',
    refs: [ref('Mark 6:17', 'Mark', 6, 17)],
    reviewed: true,
  },
  {
    id: 'pilate-stone',
    eraId: 'jesus',
    source: 'The Pilate Stone',
    date: 'AD 26–36',
    quote: '“[Pon]tius Pilatus, [Praef]ectus Iuda[ea]e”',
    translation: 'Its Latin words (prefect of Judea)',
    note: 'Found in the theatre at Caesarea in 1961, it is a dedication by the Roman governor who sentenced Jesus, with his title.',
    refs: [ref('Luke 3:1', 'Luke', 3, 1), ref('Matthew 27:2', 'Matthew', 27, 2)],
    findId: 'pilate-stone',
    reviewed: true,
  },
  {
    id: 'caiaphas',
    eraId: 'jesus',
    source: 'The Caiaphas ossuary',
    date: 'Early first century AD',
    quote: '“Yehosef bar Qayafa” (Joseph, son of Caiaphas)',
    translation: 'Its Aramaic inscription',
    note: 'An ornate bone box found in Jerusalem in 1990, likely belonging to the high priest who questioned Jesus (Josephus calls him Joseph Caiaphas).',
    refs: [ref('Matthew 26:57', 'Matthew', 26, 57)],
    findId: 'caiaphas-ossuary',
    reviewed: true,
  },
  {
    id: 'tacitus',
    eraId: 'jesus',
    source: 'Tacitus, Annals 15.44',
    date: 'c. AD 116',
    quote: 'Christus, from whom the name had its origin, suffered the extreme penalty during the reign of Tiberius at the hands of one of our procurators, Pontius Pilatus.',
    translation: 'A. J. Church and W. J. Brodribb (1876)',
    note: 'A Roman historian, no friend of Christians, writing of Nero blaming them for the fire of Rome, confirms how and when Jesus died.',
    refs: [ref('Luke 23:24–25', 'Luke', 23, 24)],
    reviewed: true,
  },
  {
    id: 'josephus-james',
    eraId: 'church',
    source: 'Josephus, Antiquities of the Jews 20.9.1',
    date: 'c. AD 93',
    quote: 'the brother of Jesus, who was called Christ, whose name was James',
    translation: 'William Whiston (1737)',
    note: 'Josephus tells how the high priest Ananus had James put to death in AD 62, naming him by his brother.',
    refs: [ref('Galatians 1:19', 'Galatians', 1, 19), ref('Acts 15:13', 'Acts', 15, 13)],
    reviewed: true,
  },
  {
    id: 'gallio',
    eraId: 'church',
    source: 'The Gallio inscription (Delphi)',
    date: 'c. AD 52',
    quote: '“Junius Gallio… proconsul”',
    translation: 'Key words (letter of Emperor Claudius)',
    note: 'A letter of Claudius names Gallio as proconsul of Achaia, which dates Paul’s time in Corinth to about AD 50–52.',
    refs: [ref('Acts 18:12', 'Acts', 18, 12)],
    findId: 'gallio-inscription',
    reviewed: true,
  },
  {
    id: 'pliny',
    eraId: 'church',
    source: 'Pliny the Younger, Letters 10.96',
    date: 'c. AD 112',
    quote: 'they were in the habit of meeting on a certain fixed day before it was light, when they sang in alternate verses a hymn to Christ, as to a god',
    translation: 'W. Melmoth, revised by W. M. L. Hutchinson (1915)',
    note: 'A Roman governor asks the emperor what to do about Christians, describing their worship within a lifetime of the apostles.',
    refs: [ref('Colossians 3:16', 'Colossians', 3, 16)],
    reviewed: true,
  },
];

export const voicesFor = (eraId: string, preview: boolean) => OUTSIDE_VOICES.filter(v => v.eraId === eraId && (preview || v.reviewed));

/** Voices that speak to a passage (same book and chapter as one of their references) */
export const voicesForRef = (r: BibleReference, preview: boolean) =>
  OUTSIDE_VOICES.filter(v => (preview || v.reviewed) && v.refs.some(x => x.ref.book === r.book && Math.abs(x.ref.chapter - r.chapter) <= 1));
