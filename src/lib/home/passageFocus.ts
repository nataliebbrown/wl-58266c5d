// ============ Home: what each passage shows us about God ============
//
// A short, God-centered title for every section of the Bible (chapter ranges that
// follow the real narrative and literary units), so "Today's reading" on Home is
// titled for the passage underneath it, not just its book. God is the main
// character of every title.

export interface PassageFocus {
  book: string;
  /** First chapter of the section */
  from: number;
  /** Last chapter of the section (inclusive) */
  to: number;
  title: string;
}

type Sections = [from: number, to: number, title: string][];

const SECTIONS: Record<string, Sections> = {
  // ---- Law ----
  Genesis: [
    [1, 2, 'The God who speaks life'],
    [3, 3, 'The God who seeks the hiding'],
    [4, 5, 'The God who hears blood cry out'],
    [6, 9, 'The God who remembers Noah'],
    [10, 11, 'The God who scatters the proud'],
    [12, 14, 'The God who calls and promises'],
    [15, 17, 'The God who cuts a covenant'],
    [18, 20, 'The God for whom nothing is too hard'],
    [21, 22, 'The God who will provide'],
    [23, 25, 'The God who guides a servant'],
    [26, 28, 'The God who meets Jacob at Bethel'],
    [29, 31, 'The God who sees the unloved'],
    [32, 36, 'The God who wrestles and blesses'],
    [37, 39, 'The God who is with Joseph'],
    [40, 41, 'The God who reveals and raises up'],
    [42, 45, 'The God who brings brothers home'],
    [46, 50, 'The God who meant it for good'],
  ],
  Exodus: [
    [1, 2, 'The God who hears His people groan'],
    [3, 4, 'The God who says I AM'],
    [5, 7, 'The God who says, Let My people go'],
    [8, 11, 'The God who is Lord over Egypt'],
    [12, 13, 'The God who passes over'],
    [14, 15, 'The God who makes a way'],
    [16, 18, 'The God who feeds and waters'],
    [19, 20, 'The God who speaks from the mountain'],
    [21, 24, 'The God who binds Himself to Israel'],
    [25, 31, 'The God who wants to dwell with us'],
    [32, 34, 'The God who is slow to anger'],
    [35, 40, 'The God whose glory fills the tent'],
  ],
  Leviticus: [
    [1, 7, 'The God who makes a way to draw near'],
    [8, 10, 'The God who must be treated as holy'],
    [11, 15, 'The God who makes the unclean clean'],
    [16, 16, 'The God who covers sin'],
    [17, 20, 'The God who says, Be holy as I am'],
    [21, 24, 'The God who sets apart His priests'],
    [25, 27, 'The God who proclaims liberty'],
  ],
  Numbers: [
    [1, 4, 'The God who counts His people'],
    [5, 6, 'The God who blesses and keeps'],
    [7, 10, 'The God who leads by cloud and fire'],
    [11, 12, 'The God who provides and defends'],
    [13, 14, 'The God who keeps His word'],
    [15, 19, 'The God who chooses His priests'],
    [20, 21, 'The God who heals by a lifted serpent'],
    [22, 24, 'The God who blesses, not curses'],
    [25, 30, 'The God who prepares a new generation'],
    [31, 36, 'The God who gives the inheritance'],
  ],
  Deuteronomy: [
    [1, 4, 'The God who carried them all the way'],
    [5, 7, 'The God who is one'],
    [8, 11, 'The God who humbles and provides'],
    [12, 16, 'The God who chooses where to meet'],
    [17, 20, 'The God who rules through just leaders'],
    [21, 26, 'The God who cares for the vulnerable'],
    [27, 30, 'The God who sets life before us'],
    [31, 34, 'The God who will never leave you'],
  ],

  // ---- History ----
  Joshua: [
    [1, 2, 'The God who is with you wherever'],
    [3, 5, 'The God who parts the Jordan'],
    [6, 8, 'The God who brings down walls'],
    [9, 12, 'The God who fights for Israel'],
    [13, 21, 'The God who gives the land'],
    [22, 24, 'The God who has kept every promise'],
  ],
  Judges: [
    [1, 2, 'The God who raises up deliverers'],
    [3, 5, 'The God who answers when they cry'],
    [6, 8, 'The God who saves by a few'],
    [9, 12, 'The God who cannot bear their misery'],
    [13, 16, 'The God who strengthens the fallen'],
    [17, 21, 'The King Israel did not have'],
  ],
  Ruth: [
    [1, 2, 'The God who shelters the foreigner'],
    [3, 4, 'The God who redeems through kinship'],
  ],
  '1 Samuel': [
    [1, 3, 'The God who hears Hannah'],
    [4, 7, 'The God who cannot be captured'],
    [8, 12, 'The God who is their true King'],
    [13, 15, 'The God who wants obedience'],
    [16, 17, 'The God who looks at the heart'],
    [18, 24, 'The God who protects His anointed'],
    [25, 31, 'The God who repays and restrains'],
  ],
  '2 Samuel': [
    [1, 5, 'The God who establishes David'],
    [6, 7, 'The God who promises a forever house'],
    [8, 10, 'The God who shows kindness'],
    [11, 12, 'The God who confronts and forgives'],
    [13, 18, 'The God who is with David in exile'],
    [19, 24, 'The God who is David’s rock'],
  ],
  '1 Kings': [
    [1, 4, 'The God who gives wisdom'],
    [5, 8, 'The God no temple can contain'],
    [9, 11, 'The God who warns the wandering heart'],
    [12, 16, 'The God who keeps a lamp for David'],
    [17, 18, 'The God who answers by fire'],
    [19, 19, 'The God of the gentle whisper'],
    [20, 22, 'The God whose word cannot fail'],
  ],
  '2 Kings': [
    [1, 2, 'The God who takes Elijah up'],
    [3, 5, 'The God who heals and provides'],
    [6, 8, 'The God whose armies surround us'],
    [9, 12, 'The God who judges and preserves'],
    [13, 17, 'The God who warned again and again'],
    [18, 20, 'The God who answers Hezekiah'],
    [21, 23, 'The God whose word is found again'],
    [24, 25, 'The God who keeps David’s line'],
  ],
  '1 Chronicles': [
    [1, 9, 'The God who remembers every name'],
    [10, 12, 'The God who turns the kingdom to David'],
    [13, 16, 'The God whose love endures forever'],
    [17, 17, 'The God who builds David a house'],
    [18, 22, 'The God who gives rest'],
    [23, 27, 'The God who orders His worship'],
    [28, 29, 'The God to whom everything belongs'],
  ],
  '2 Chronicles': [
    [1, 4, 'The God who gives Solomon wisdom'],
    [5, 7, 'The God who hears and heals the land'],
    [8, 9, 'The God whose wisdom draws the nations'],
    [10, 16, 'The God who helps those who rely on Him'],
    [17, 20, 'The God who fights the battle'],
    [21, 28, 'The God who sends prophets to warn'],
    [29, 32, 'The God who is gracious and merciful'],
    [33, 33, 'The God who hears Manasseh'],
    [34, 36, 'The God who stirs a king’s heart'],
  ],
  Ezra: [
    [1, 2, 'The God who brings His people home'],
    [3, 6, 'The God whose house is rebuilt'],
    [7, 8, 'The God whose good hand is on us'],
    [9, 10, 'The God who leaves a remnant'],
  ],
  Nehemiah: [
    [1, 2, 'The God of heaven who grants success'],
    [3, 6, 'The God who fights for the builders'],
    [7, 9, 'The God who never forsook them'],
    [10, 13, 'The God who is to be remembered'],
  ],
  Esther: [
    [1, 2, 'The God who places Esther'],
    [3, 5, 'The God of such a time as this'],
    [6, 7, 'The God who turns the tables'],
    [8, 10, 'The God who turns sorrow to joy'],
  ],

  // ---- Wisdom and Poetry ----
  Job: [
    [1, 2, 'The God who boasts in His servant'],
    [3, 14, 'The God who seems silent'],
    [15, 21, 'The God who lives to redeem'],
    [22, 31, 'The God whose wisdom is hidden'],
    [32, 37, 'The God who speaks through pain'],
    [38, 41, 'The God who answers from the storm'],
    [42, 42, 'The God who restores Job'],
  ],
  Psalms: [
    [1, 2, 'The God who sets His King on Zion'],
    [3, 7, 'The God who is a shield around me'],
    [8, 10, 'The God whose name is majestic'],
    [11, 17, 'The God who is my refuge'],
    [18, 21, 'The God whose heavens declare His glory'],
    [22, 24, 'The Shepherd who leads me'],
    [25, 31, 'The God who is my light and salvation'],
    [32, 34, 'The God who forgives and delivers'],
    [35, 41, 'The God whose love reaches the heavens'],
    [42, 49, 'The God who is our refuge and strength'],
    [50, 55, 'The God who creates a clean heart'],
    [56, 64, 'The God my soul thirsts for'],
    [65, 72, 'The God who crowns the year'],
    [73, 78, 'The God who is my portion forever'],
    [79, 89, 'The God whose covenant love will not fail'],
    [90, 92, 'The God who is our dwelling place'],
    [93, 100, 'The Lord who reigns'],
    [101, 106, 'The God who remembers we are dust'],
    [107, 113, 'The God whose love endures'],
    [114, 118, 'The God whose steadfast love is great'],
    [119, 119, 'The God whose word is a lamp'],
    [120, 134, 'The God who keeps your going out'],
    [135, 139, 'The God who knows me completely'],
    [140, 145, 'The God who is near to all who call'],
    [146, 150, 'The God whom everything praises'],
  ],
  Proverbs: [
    [1, 4, 'The God who gives wisdom'],
    [5, 7, 'The God who sees every path'],
    [8, 9, 'The God whose Wisdom was there at creation'],
    [10, 15, 'The God who weighs the heart'],
    [16, 22, 'The God who directs our steps'],
    [23, 29, 'The God who defends the poor'],
    [30, 31, 'The God whose every word is true'],
  ],
  Ecclesiastes: [
    [1, 2, 'The God who gives what we can’t grasp'],
    [3, 4, 'The God who makes everything beautiful'],
    [5, 8, 'The God who is in heaven'],
    [9, 10, 'The God in whose hand we are'],
    [11, 12, 'The God who brings every deed to light'],
  ],
  'Song of Solomon': [
    [1, 2, 'The God who made love good'],
    [3, 5, 'The God of love that seeks'],
    [6, 8, 'The God whose love is strong as death'],
  ],

  // ---- Prophets ----
  Isaiah: [
    [1, 5, 'The God who reasons with His people'],
    [6, 6, 'The God who is holy, holy, holy'],
    [7, 12, 'The God who is with us'],
    [13, 23, 'The God who rules the nations'],
    [24, 27, 'The God who swallows up death'],
    [28, 35, 'The God who lays a cornerstone'],
    [36, 39, 'The God who defends Jerusalem'],
    [40, 40, 'The God who comforts His people'],
    [41, 45, 'The God who says, Do not fear'],
    [46, 48, 'The God who carries you'],
    [49, 52, 'The God who will not forget you'],
    [53, 53, 'The God whose servant bears our sin'],
    [54, 55, 'The God whose ways are higher'],
    [56, 59, 'The God whose arm saves'],
    [60, 62, 'The God who rises as your light'],
    [63, 66, 'The God who makes all things new'],
  ],
  Jeremiah: [
    [1, 1, 'The God who knew you before birth'],
    [2, 6, 'The God of living water'],
    [7, 10, 'The God who desires true worship'],
    [11, 15, 'The God who grieves His people’s sin'],
    [16, 20, 'The God who is the potter'],
    [21, 25, 'The God who raises a righteous Branch'],
    [26, 29, 'The God who has plans to give hope'],
    [30, 33, 'The God of the new covenant'],
    [34, 39, 'The God whose word stands'],
    [40, 45, 'The God who warns the remnant'],
    [46, 52, 'The God who judges every nation'],
  ],
  Lamentations: [
    [1, 2, 'The God who sees the city’s ruin'],
    [3, 3, 'The God whose mercies are new'],
    [4, 5, 'The God who reigns forever'],
  ],
  Ezekiel: [
    [1, 3, 'The God whose glory goes into exile'],
    [4, 11, 'The God whose glory departs'],
    [12, 24, 'The God who takes no pleasure in death'],
    [25, 32, 'The God who judges the proud nations'],
    [33, 34, 'The God who shepherds His sheep'],
    [35, 37, 'The God who gives a new heart'],
    [38, 39, 'The God who makes Himself known'],
    [40, 48, 'The God who is there'],
  ],
  Daniel: [
    [1, 2, 'The God who reveals mysteries'],
    [3, 3, 'The God who is with us in the fire'],
    [4, 5, 'The Most High who rules'],
    [6, 6, 'The God who shuts lions’ mouths'],
    [7, 8, 'The God who gives the Son of Man a kingdom'],
    [9, 9, 'The God who keeps covenant and mercy'],
    [10, 12, 'The God who holds the end'],
  ],
  Hosea: [
    [1, 3, 'The God who loves the unfaithful'],
    [4, 10, 'The God who desires mercy'],
    [11, 14, 'The God who heals their waywardness'],
  ],
  Joel: [
    [1, 2, 'The God who restores the years'],
    [3, 3, 'The God who is a refuge'],
  ],
  Amos: [
    [1, 2, 'The God who roars from Zion'],
    [3, 6, 'The God who wants justice to roll'],
    [7, 9, 'The God who restores David’s tent'],
  ],
  Obadiah: [[1, 1, 'The God who brings down the proud']],
  Jonah: [
    [1, 2, 'The God who pursues the runaway'],
    [3, 4, 'The God who is slow to anger'],
  ],
  Micah: [
    [1, 3, 'The God who comes to judge'],
    [4, 5, 'The God who sends a ruler from Bethlehem'],
    [6, 7, 'The God who delights in mercy'],
  ],
  Nahum: [[1, 3, 'The God who is good, a stronghold']],
  Habakkuk: [
    [1, 2, 'The God who answers the prophet'],
    [3, 3, 'The God who is my strength'],
  ],
  Zephaniah: [
    [1, 2, 'The God whose day is near'],
    [3, 3, 'The God who rejoices over you'],
  ],
  Haggai: [[1, 2, 'The God who says, I am with you']],
  Zechariah: [
    [1, 6, 'The God who returns to His people'],
    [7, 8, 'The God who wants justice and mercy'],
    [9, 11, 'The God whose King comes humbly'],
    [12, 14, 'The God who opens a fountain'],
  ],
  Malachi: [
    [1, 2, 'The God who has loved you'],
    [3, 4, 'The God who sends His messenger'],
  ],

  // ---- Gospels ----
  Matthew: [
    [1, 2, 'The God who keeps His promise in Jesus'],
    [3, 4, 'The God who is pleased with His Son'],
    [5, 7, 'The God who blesses the poor in spirit'],
    [8, 9, 'The God who touches and heals'],
    [10, 12, 'The God who gives rest'],
    [13, 13, 'The God whose kingdom grows'],
    [14, 17, 'The God revealed in the Son'],
    [18, 20, 'The God who seeks the one'],
    [21, 23, 'The King who comes on a donkey'],
    [24, 25, 'The King who will return'],
    [26, 27, 'The God who gives His Son'],
    [28, 28, 'The God who raises Jesus'],
  ],
  Mark: [
    [1, 1, 'The God whose kingdom has come near'],
    [2, 3, 'The God who forgives and calls'],
    [4, 5, 'The God whom wind and sea obey'],
    [6, 8, 'The God who feeds the multitude'],
    [9, 10, 'The God who came to serve'],
    [11, 13, 'The King who enters Jerusalem'],
    [14, 15, 'The God who gives His life'],
    [16, 16, 'The God who raises the crucified'],
  ],
  Luke: [
    [1, 2, 'The God who keeps His word'],
    [3, 4, 'The God who anoints Jesus'],
    [5, 6, 'The God who calls sinners'],
    [7, 8, 'The God who forgives much'],
    [9, 10, 'The God who sends and shows mercy'],
    [11, 13, 'The God who gives good gifts'],
    [14, 15, 'The God who runs to the prodigal'],
    [16, 18, 'The God who hears the humble'],
    [19, 19, 'The God who seeks the lost'],
    [20, 21, 'The God of the living'],
    [22, 23, 'The God who gives His body'],
    [24, 24, 'The God who opens their eyes'],
  ],
  John: [
    [1, 1, 'The Word who became flesh'],
    [2, 3, 'The God who so loved the world'],
    [4, 4, 'The God who gives living water'],
    [5, 6, 'The God who is the Bread of Life'],
    [7, 8, 'The God who is the Light of the World'],
    [9, 10, 'The Shepherd who lays down His life'],
    [11, 12, 'The God who is the resurrection'],
    [13, 14, 'The God who washes feet'],
    [15, 17, 'The God who abides in us'],
    [18, 19, 'The King who is lifted up'],
    [20, 21, 'The God who restores and sends'],
  ],

  // ---- Church ----
  Acts: [
    [1, 2, 'The God who pours out His Spirit'],
    [3, 5, 'The God whose name heals'],
    [6, 7, 'The God who is not confined'],
    [8, 9, 'The God who turns enemies to witnesses'],
    [10, 12, 'The God who shows no partiality'],
    [13, 15, 'The God who opens the door to Gentiles'],
    [16, 18, 'The God in whom we live and move'],
    [19, 20, 'The God whose word spreads'],
    [21, 26, 'The God who stands by Paul'],
    [27, 28, 'The God whose kingdom goes unhindered'],
  ],

  // ---- Letters ----
  Romans: [
    [1, 3, 'The God who is righteous'],
    [4, 5, 'The God who justifies by faith'],
    [6, 7, 'The God who sets us free from sin'],
    [8, 8, 'The God who works all things for good'],
    [9, 11, 'The God whose mercy is deep'],
    [12, 13, 'The God who transforms us'],
    [14, 16, 'The God who welcomes us'],
  ],
  '1 Corinthians': [
    [1, 4, 'The God who chose the foolish'],
    [5, 7, 'The God who bought you with a price'],
    [8, 11, 'The God from whom are all things'],
    [12, 14, 'The God who gives gifts by one Spirit'],
    [15, 16, 'The God who gives victory over death'],
  ],
  '2 Corinthians': [
    [1, 2, 'The God of all comfort'],
    [3, 5, 'The God who makes us new'],
    [6, 7, 'The God who comforts the downcast'],
    [8, 9, 'The God who loves a cheerful giver'],
    [10, 13, 'The God whose grace is sufficient'],
  ],
  Galatians: [
    [1, 2, 'The God who reveals His Son'],
    [3, 4, 'The God who adopts us as children'],
    [5, 6, 'The God who sets us free'],
  ],
  Ephesians: [
    [1, 1, 'The God who chose us in Christ'],
    [2, 3, 'The God who is rich in mercy'],
    [4, 6, 'The God who makes us one body'],
  ],
  Philippians: [
    [1, 1, 'The God who finishes what He starts'],
    [2, 2, 'The God who humbled Himself'],
    [3, 4, 'The God whose peace guards your heart'],
  ],
  Colossians: [
    [1, 2, 'The God in whom all fullness dwells'],
    [3, 4, 'The God who hides our life in Christ'],
  ],
  '1 Thessalonians': [
    [1, 3, 'The God who chose you'],
    [4, 5, 'The God who will bring them with Jesus'],
  ],
  '2 Thessalonians': [[1, 3, 'The God who is faithful to guard you']],
  '1 Timothy': [
    [1, 3, 'The God who wants all to be saved'],
    [4, 6, 'The God who richly provides'],
  ],
  '2 Timothy': [
    [1, 2, 'The God who remains faithful'],
    [3, 4, 'The God who breathes out Scripture'],
  ],
  Titus: [[1, 3, 'The God whose grace has appeared']],
  Philemon: [[1, 1, 'The God who makes brothers of us']],
  Hebrews: [
    [1, 2, 'The God who speaks through His Son'],
    [3, 4, 'The God who gives a Sabbath rest'],
    [5, 7, 'The God whose High Priest lives forever'],
    [8, 10, 'The God of a better covenant'],
    [11, 11, 'The God who rewards those who seek Him'],
    [12, 13, 'The God who disciplines in love'],
  ],
  James: [
    [1, 2, 'The God who gives generously'],
    [3, 5, 'The God who draws near to the humble'],
  ],
  '1 Peter': [
    [1, 2, 'The God who gives a living hope'],
    [3, 5, 'The God who cares for you'],
  ],
  '2 Peter': [
    [1, 1, 'The God whose power gives all we need'],
    [2, 3, 'The God who is patient'],
  ],
  '1 John': [
    [1, 2, 'The God who is light'],
    [3, 3, 'The God who calls us His children'],
    [4, 5, 'The God who is love'],
  ],
  '2 John': [[1, 1, 'The God of truth and love']],
  '3 John': [[1, 1, 'The God whose truth we walk in']],
  Jude: [[1, 1, 'The God who keeps you from stumbling']],
  Revelation: [
    [1, 1, 'The God who is, and was, and is to come'],
    [2, 3, 'The God who walks among His churches'],
    [4, 5, 'The Lamb who is worthy'],
    [6, 11, 'The God whose judgments are true'],
    [12, 14, 'The God who defeats the dragon'],
    [15, 18, 'The God who judges Babylon'],
    [19, 20, 'The King of kings who rides out'],
    [21, 22, 'The God who makes all things new'],
  ],
};

export const PASSAGE_FOCUS: PassageFocus[] = Object.entries(SECTIONS).flatMap(([book, sections]) =>
  sections.map(([from, to, title]) => ({ book, from, to, title }))
);

/**
 * The title of the section covering most of a span of chapters (one chapter, or
 * a day's reading such as Genesis 4–6). Spans that cross books only count the
 * first book's chapters. Ties go to the first section.
 */
export function passageTitle(book: string, chapter: number, endBook?: string, endChapter?: number): string | undefined {
  const sections = PASSAGE_FOCUS.filter(s => s.book === book);
  if (!sections.length) return undefined;
  const last = endBook && endBook !== book ? Infinity : (endChapter ?? chapter);
  const end = Math.max(chapter, last);
  let best: PassageFocus | undefined;
  let bestOverlap = 0;
  for (const s of sections) {
    const overlap = Math.min(s.to, end) - Math.max(s.from, chapter) + 1;
    if (overlap > bestOverlap) {
      best = s;
      bestOverlap = overlap;
    }
  }
  return best?.title;
}
