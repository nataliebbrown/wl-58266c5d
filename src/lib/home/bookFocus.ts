// ============ Home: what each book of the Bible shows us about God ============
//
// One short, God-centered title and reflection per book, with a key verse.
// Used on the Home dashboard for today's reading and Sophia's reflection.

export interface BookFocus {
  /** "The God who makes a way" */
  title: string;
  /** One or two sentences about what God does or reveals in this book */
  reflection: string;
  /** Key verse, e.g. "Exodus 14:13–14" */
  ref: string;
}

export const BOOK_FOCUS: Record<string, BookFocus> = {
  Genesis: { title: 'The God who speaks life', reflection: 'God spoke, and there was light. Long before anyone asked, He was already making a world and keeping a promise.', ref: 'Genesis 1:3' },
  Exodus: { title: 'The God who makes a way', reflection: 'At the sea, God made a way where His people could see none. His faithfulness didn’t depend on their certainty.', ref: 'Exodus 14:13–14' },
  Leviticus: { title: 'The God who dwells near', reflection: 'The holy God made a way to live among His people. Every offering points to how seriously, and how gladly, He draws near.', ref: 'Leviticus 26:12' },
  Numbers: { title: 'The God who leads', reflection: 'Through forty years of wandering, God still went before His people by cloud and fire. He did not leave them in the wilderness.', ref: 'Numbers 9:17' },
  Deuteronomy: { title: 'The God who remembers', reflection: 'Before they entered the land, God reminded His people who He is: one Lord, who chose them in love and kept His word.', ref: 'Deuteronomy 7:9' },
  Joshua: { title: 'The God who keeps His word', reflection: 'Not one of God’s good promises failed. The land was His gift, given by His strength, not theirs.', ref: 'Joshua 21:45' },
  Judges: { title: 'The God who rescues again', reflection: 'Again and again His people turned away, and again and again God raised up a deliverer. His patience outlasts their failure.', ref: 'Judges 2:18' },
  Ruth: { title: 'The God who redeems', reflection: 'In an ordinary harvest field, God was quietly at work, providing a redeemer and weaving a family into the line of David.', ref: 'Ruth 4:14' },
  '1 Samuel': { title: 'The God who sees the heart', reflection: 'People look at the outward appearance, but God looks at the heart. He chooses the overlooked and raises the humble.', ref: '1 Samuel 16:7' },
  '2 Samuel': { title: 'The God who builds a house', reflection: 'David wanted to build God a house; instead God promised to build David a house, a kingdom that would last forever.', ref: '2 Samuel 7:16' },
  '1 Kings': { title: 'The God who answers', reflection: 'On Mount Carmel, God answered with fire, and then met a weary prophet in a gentle whisper. He is Lord of both.', ref: '1 Kings 18:39' },
  '2 Kings': { title: 'The God who is patient', reflection: 'Through prophet after prophet, God warned and called His people back. Even in judgment, He kept a remnant and a promise.', ref: '2 Kings 17:13' },
  '1 Chronicles': { title: 'The God who reigns', reflection: 'Yours, Lord, is the greatness and the power and the glory. Israel’s whole story is told around the God who rules over all.', ref: '1 Chronicles 29:11' },
  '2 Chronicles': { title: 'The God who hears', reflection: 'God promised that when His people humbly turn and pray, He will hear from heaven, forgive, and heal.', ref: '2 Chronicles 7:14' },
  Ezra: { title: 'The God who restores', reflection: 'God stirred a foreign king’s heart to send His people home. The good hand of their God was on them.', ref: 'Ezra 7:9' },
  Nehemiah: { title: 'The God whose joy is strength', reflection: 'As the walls rose and the Law was read, God’s people learned that the joy of the Lord is their strength.', ref: 'Nehemiah 8:10' },
  Esther: { title: 'The God who is hidden but present', reflection: 'God’s name never appears in Esther, yet His care is everywhere. He placed the right person in the right place for such a time.', ref: 'Esther 4:14' },
  Job: { title: 'The God beyond our understanding', reflection: 'Out of the storm, God answered Job, not with explanations but with Himself. He is wiser and nearer than our questions.', ref: 'Job 38:4' },
  Psalms: { title: 'The God we can bring everything to', reflection: 'In praise and in lament, the psalms bring every feeling to God. He is a refuge, a shepherd, and a very present help.', ref: 'Psalm 46:1' },
  Proverbs: { title: 'The God who gives wisdom', reflection: 'The fear of the Lord is the beginning of wisdom. Real wisdom starts with knowing who God is.', ref: 'Proverbs 9:10' },
  Ecclesiastes: { title: 'The God who gives meaning', reflection: 'Under the sun, everything can feel like vapor. But God has set eternity in the human heart, and only He gives life lasting meaning.', ref: 'Ecclesiastes 3:11' },
  'Song of Solomon': { title: 'The God of faithful love', reflection: 'Love is as strong as death. This song celebrates the kind of love God made, and points to His own unquenchable love.', ref: 'Song of Solomon 8:6' },
  Isaiah: { title: 'The Holy One who comforts', reflection: 'Isaiah saw the Lord high and lifted up, and heard Him say, “Comfort my people.” The holy God is also the God who saves.', ref: 'Isaiah 40:1' },
  Jeremiah: { title: 'The God of the new covenant', reflection: 'Even as Jerusalem fell, God promised a new covenant: He would write His law on their hearts and remember their sin no more.', ref: 'Jeremiah 31:33' },
  Lamentations: { title: 'The God whose mercies are new', reflection: 'In the ruins, the poet remembered: the Lord’s mercies never come to an end. They are new every morning.', ref: 'Lamentations 3:22–23' },
  Ezekiel: { title: 'The God who gives new hearts', reflection: 'God showed Ezekiel dry bones coming to life. He promised to give His people a new heart and put His Spirit within them.', ref: 'Ezekiel 36:26' },
  Daniel: { title: 'The God who rules the nations', reflection: 'Kings rise and fall, but the Most High rules over the kingdoms of men. His kingdom will never be destroyed.', ref: 'Daniel 2:44' },
  Hosea: { title: 'The God who pursues', reflection: 'Like a faithful husband with an unfaithful wife, God goes after His wandering people and speaks tenderly to them.', ref: 'Hosea 2:14' },
  Joel: { title: 'The God who pours out His Spirit', reflection: 'After the locusts, God promised to restore the years and pour out His Spirit on all people.', ref: 'Joel 2:28' },
  Amos: { title: 'The God of justice', reflection: 'God cares how the poor are treated. He calls for justice to roll down like waters.', ref: 'Amos 5:24' },
  Obadiah: { title: 'The God who sets things right', reflection: 'Pride will not have the last word. The kingdom will belong to the Lord.', ref: 'Obadiah 1:21' },
  Jonah: { title: 'The God of second chances', reflection: 'God pursued a runaway prophet and spared a city that repented. His compassion reaches further than we expect.', ref: 'Jonah 4:2' },
  Micah: { title: 'The God who delights in mercy', reflection: 'Who is a God like this, who pardons sin and delights in steadfast love? He will cast our sins into the depths of the sea.', ref: 'Micah 7:18' },
  Nahum: { title: 'The God who is a refuge', reflection: 'The Lord is slow to anger and great in power. He is good, a stronghold in the day of trouble.', ref: 'Nahum 1:7' },
  Habakkuk: { title: 'The God worth trusting', reflection: 'Habakkuk brought hard questions to God, and ended in joy: even if the fig tree does not blossom, I will rejoice in the Lord.', ref: 'Habakkuk 3:18' },
  Zephaniah: { title: 'The God who sings over you', reflection: 'The Lord your God is in your midst, a mighty one who saves. He rejoices over His people with singing.', ref: 'Zephaniah 3:17' },
  Haggai: { title: 'The God who is with us', reflection: 'When the rebuilding stalled, God sent one simple word: “I am with you.”', ref: 'Haggai 1:13' },
  Zechariah: { title: 'The God whose Spirit does the work', reflection: 'Not by might, nor by power, but by My Spirit, says the Lord. He promised a humble King riding on a donkey.', ref: 'Zechariah 4:6' },
  Malachi: { title: 'The God who does not change', reflection: '“I the Lord do not change.” Even after centuries of failure, God still promised the sun of righteousness would rise.', ref: 'Malachi 3:6' },
  Matthew: { title: 'God with us', reflection: 'Jesus is Immanuel, God with us, the promised King. He began with “God with us” and ended with “I am with you always.”', ref: 'Matthew 1:23' },
  Mark: { title: 'The God who serves', reflection: 'The Son of Man came not to be served but to serve, and to give His life as a ransom for many.', ref: 'Mark 10:45' },
  Luke: { title: 'The God who seeks the lost', reflection: 'The Son of Man came to seek and to save the lost. Luke is full of outsiders welcomed home.', ref: 'Luke 19:10' },
  John: { title: 'The Word who became flesh', reflection: 'The Word who was with God and was God became flesh and lived among us. In Jesus, we see the Father.', ref: 'John 1:14' },
  Acts: { title: 'The Spirit who sends', reflection: 'The risen Jesus poured out His Spirit, and the good news went from Jerusalem to the ends of the earth.', ref: 'Acts 1:8' },
  Romans: { title: 'The God who justifies', reflection: 'God shows His love in this: while we were still sinners, Christ died for us. Nothing can separate us from His love.', ref: 'Romans 5:8' },
  '1 Corinthians': { title: 'The God of love and wisdom', reflection: 'The message of the cross looks foolish to the world, but it is the power and wisdom of God.', ref: '1 Corinthians 1:18' },
  '2 Corinthians': { title: 'The God of all comfort', reflection: 'God comforts us in all our troubles. His power is made perfect in weakness.', ref: '2 Corinthians 12:9' },
  Galatians: { title: 'The God who sets us free', reflection: 'For freedom Christ has set us free. We are children of God through faith, not by earning it.', ref: 'Galatians 5:1' },
  Ephesians: { title: 'The God rich in mercy', reflection: 'God, being rich in mercy, made us alive with Christ. By grace you have been saved.', ref: 'Ephesians 2:4–5' },
  Philippians: { title: 'The God who finishes His work', reflection: 'He who began a good work in you will carry it on to completion. His peace guards our hearts.', ref: 'Philippians 1:6' },
  Colossians: { title: 'Christ, the image of God', reflection: 'Jesus is the image of the invisible God. All things were created through Him and hold together in Him.', ref: 'Colossians 1:15' },
  '1 Thessalonians': { title: 'The God of hope', reflection: 'We do not grieve as those without hope. The Lord Himself will come, and we will always be with Him.', ref: '1 Thessalonians 4:17' },
  '2 Thessalonians': { title: 'The Lord who is faithful', reflection: 'The Lord is faithful. He will strengthen you and guard you.', ref: '2 Thessalonians 3:3' },
  '1 Timothy': { title: 'The God who wants all to be saved', reflection: 'God our Savior desires all people to be saved. There is one mediator between God and humanity, Christ Jesus.', ref: '1 Timothy 2:4–5' },
  '2 Timothy': { title: 'The God who breathes Scripture', reflection: 'All Scripture is breathed out by God. He gives a spirit not of fear but of power, love, and self-control.', ref: '2 Timothy 3:16' },
  Titus: { title: 'The God whose grace appears', reflection: 'The grace of God has appeared, bringing salvation. He saved us because of His mercy, not our works.', ref: 'Titus 2:11' },
  Philemon: { title: 'The God who reconciles', reflection: 'In a short letter about a runaway slave, the gospel turns a stranger into a beloved brother.', ref: 'Philemon 1:16' },
  Hebrews: { title: 'The God who has spoken in His Son', reflection: 'Long ago God spoke through the prophets; now He has spoken through His Son, our great High Priest.', ref: 'Hebrews 1:1–2' },
  James: { title: 'The Father of lights', reflection: 'Every good and perfect gift comes from the Father of lights, who does not change like shifting shadows.', ref: 'James 1:17' },
  '1 Peter': { title: 'The God of living hope', reflection: 'In His great mercy, God has given us new birth into a living hope through the resurrection of Jesus.', ref: '1 Peter 1:3' },
  '2 Peter': { title: 'The God who is patient', reflection: 'The Lord is not slow to keep His promise. He is patient, not wanting anyone to perish.', ref: '2 Peter 3:9' },
  '1 John': { title: 'God is love', reflection: 'God is love. We love because He first loved us.', ref: '1 John 4:16' },
  '2 John': { title: 'The God of truth and love', reflection: 'Grace, mercy, and peace come from God the Father and from Jesus Christ, in truth and love.', ref: '2 John 1:3' },
  '3 John': { title: 'The God who is good', reflection: 'Whoever does good is from God. His people show His goodness when they welcome others.', ref: '3 John 1:11' },
  Jude: { title: 'The God who keeps us', reflection: 'To Him who is able to keep you from stumbling and present you blameless with great joy.', ref: 'Jude 1:24' },
  Revelation: { title: 'The God who makes all things new', reflection: 'God will dwell with His people and wipe away every tear. “Behold, I am making all things new.”', ref: 'Revelation 21:5' },
};

export function getBookFocus(book: string): BookFocus | undefined {
  return BOOK_FOCUS[book];
}

// ============ A verse about God for the day ============

export interface DayVerse {
  text: string;
  ref: string;
}

// World English Bible (public domain)
const MORNING_VERSES: DayVerse[] = [
  { text: 'Be still, and know that I am God.', ref: 'Psalm 46:10' },
  { text: 'They are new every morning. Great is your faithfulness.', ref: 'Lamentations 3:23' },
  { text: 'Yahweh is my shepherd; I shall lack nothing.', ref: 'Psalm 23:1' },
  { text: 'Jesus Christ is the same yesterday, today, and forever.', ref: 'Hebrews 13:8' },
  { text: 'Oh taste and see that Yahweh is good.', ref: 'Psalm 34:8' },
  { text: 'Don’t you be afraid, for I am with you. Don’t be dismayed, for I am your God.', ref: 'Isaiah 41:10' },
  { text: 'Yahweh is good to all. His tender mercies are over all his works.', ref: 'Psalm 145:9' },
];

const NIGHT_VERSES: DayVerse[] = [
  { text: 'Be still, and know that I am God.', ref: 'Psalm 46:10' },
  { text: 'In peace I will both lay myself down and sleep, for you, Yahweh alone, make me live in safety.', ref: 'Psalm 4:8' },
  { text: 'Behold, he who keeps Israel will neither slumber nor sleep.', ref: 'Psalm 121:4' },
  { text: 'The light shines in the darkness, and the darkness hasn’t overcome it.', ref: 'John 1:5' },
  { text: 'Yahweh, your God, is among you, a mighty one who will save.', ref: 'Zephaniah 3:17' },
  { text: 'God is love, and he who remains in love remains in God, and God remains in him.', ref: '1 John 4:16' },
  { text: 'Jesus Christ is the same yesterday, today, and forever.', ref: 'Hebrews 13:8' },
];

export const ALL_DAY_VERSES = [...MORNING_VERSES, ...NIGHT_VERSES];

export function getDayVerse(night: boolean, date = new Date()): DayVerse {
  const list = night ? NIGHT_VERSES : MORNING_VERSES;
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86_400_000);
  return list[dayOfYear % list.length];
}

/** "Exodus 14:13–14" -> { book, chapter, verse, endVerse } */
export function parseFocusRef(ref: string): { book: string; chapter: number; verse: number; endVerse?: number } | null {
  const m = ref.match(/^(.+?) (\d+):(\d+)(?:–(\d+))?$/);
  if (!m) return null;
  const book = m[1] === 'Psalm' ? 'Psalms' : m[1];
  return { book, chapter: Number(m[2]), verse: Number(m[3]), endVerse: m[4] ? Number(m[4]) : undefined };
}
