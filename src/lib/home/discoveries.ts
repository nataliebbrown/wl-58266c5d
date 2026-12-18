// ============ First discoveries ============
//
// A long-time reader's first visit: Sophia's welcome offers three passages
// they already know. Each one opens as an annotated page on the Bible
// (marks on the text, lines out to margin notes), then a thread through
// Scripture, then ways to go deeper. Home then follows the passage they chose.
//
// Scripture is quoted from the Berean Standard Bible (public domain).
// DRAFT content: review list in docs/patterns-review.md ("Home discovery").

import type { BibleReference } from '@/lib/bibleApi';
import type { BeginnerStep } from './beginner';

export interface CitedRef {
  label: string;
  ref: BibleReference;
}

const at = (label: string, book: string, chapter: number, verse?: number): CitedRef => ({ label, ref: verse ? { book, chapter, verse } : { book, chapter } });

/** Line drawings for the thread (see ThreadIcon in the walkthrough) */
export type ThreadIconName = 'altar' | 'star' | 'bowl' | 'sheaf' | 'hands' | 'crook' | 'crown' | 'broken' | 'search' | 'cross' | 'water' | 'pole' | 'globe' | 'eye' | 'sun';

export type MarkStyle = 'highlight' | 'underline' | 'circle';

export interface PassageMark {
  /** Exact words in the verse (first occurrence is marked) */
  phrase: string;
  style: MarkStyle;
  note: { title: string; body: string; cites?: CitedRef[] };
}

export interface Discovery {
  id: string;
  /** The welcome card */
  card: { ref: string; title: string; quote: string };
  /** The annotated page on the Bible */
  walkthrough: {
    book: string;
    chapter: number;
    label: string;
    minutes: number;
    heading: string;
    intro: string;
    /** What was going on before these verses, shown above the passage */
    context: { heading: string; paragraphs: string[]; cites: CitedRef[] };
    verses: { n: number; text: string; context?: boolean; marks?: PassageMark[] }[];
    threadTitle: string;
    threadSub: string;
    finale: string;
  };
  /** Home hero */
  title: string;
  verse: { text: string; emphasis: string; cite: CitedRef };
  lede: string[];
  minutes: number;
  thread: {
    title: string;
    sub: string;
    rows: { icon: ThreadIconName; to: string; from?: string; cite: CitedRef; note: string }[];
    end: { title: string; cites: CitedRef[] };
  };
  /** The full discovery, read in the overlay on Home */
  sections: { heading: string; body: string; cites?: CitedRef[] }[];
  closingQuestion: string;
  /** Sophia's note beside it on Home */
  reflection: { place: string; text: string; cite: CitedRef };
  /** Sophia's starter questions on Home */
  questions: { label: string; prompt: string }[];
  /** Three ways deeper: on Home's card and at the end of the page */
  steps: BeginnerStep[];
  /** For people who teach or lead groups */
  teach: { title: string; summary: string; outline: { step: string; minutes: number }[] };
  reviewed: boolean;
  /** Set when Sophia wrote this discovery (not one of the hand-written starters) */
  generated?: { model: string; createdAt: string; cached: boolean };
  /** Generated discoveries: every Scripture reference it draws on, checked, with its BSB text */
  sources?: { label: string; ref: BibleReference; text: string }[];
}

const sophiaStep = (question: string, prompt: string): BeginnerStep => ({
  id: 'sophia',
  kind: 'sophia',
  tag: 'Reflect with Sophia',
  time: 'Open-ended',
  label: question,
  detail: 'A sentence or two is enough.',
  prompt: `Help me reflect: ${prompt} Ask me one question at a time.`,
});

// ================================================================
// Romans 8: the firstborn
// ================================================================

export const FIRSTBORN: Discovery = {
  id: 'romans-8',
  card: { ref: 'Romans 8:28–30', title: 'The verse after the famous one', quote: '“God works all things together for the good…”' },
  walkthrough: {
    book: 'Romans',
    chapter: 8,
    label: 'Romans 8:28–30',
    minutes: 8,
    heading: 'You know verse 28. This time, keep reading.',
    intro: 'Verse 28 is often read on its own. But Paul doesn’t stop there, and the next verse reaches all the way back to Genesis.',
    context: {
      heading: 'Where Paul is in his letter',
      paragraphs: [
        'Paul is writing to the believers in Rome, a church of Jewish and Gentile Christians he has not yet visited. For seven chapters he has laid out the gospel: everyone has sinned, God justifies the ungodly through faith in Christ, and the law cannot do what only grace can.',
        'Chapter 8 is where it all lands. It opens with “no condemnation for those who are in Christ Jesus,” then calls believers God’s adopted children and “co-heirs with Christ.” Just before our verses, Paul admits that creation groans, that we groan too, and that when we don’t know how to pray, the Spirit Himself intercedes for us. Verse 28 is spoken into that groaning.',
      ],
      cites: [at('Romans 8:1', 'Romans', 8, 1), at('Romans 8:15–17', 'Romans', 8, 15), at('Romans 8:18–27', 'Romans', 8, 18)],
    },
    verses: [
      { n: 27, context: true, text: 'And He who searches our hearts knows the mind of the Spirit, because the Spirit intercedes for the saints according to the will of God.' },
      {
        n: 28,
        text: 'And we know that God works all things together for the good of those who love Him, who are called according to His purpose.',
        marks: [
          {
            phrase: 'God works all things together for the good',
            style: 'underline',
            note: { title: 'Where most readers stop', body: 'This promise is often quoted on its own, as comfort in hard times. It is true, but Paul hasn’t finished his thought.' },
          },
          {
            phrase: 'His purpose',
            style: 'circle',
            note: { title: 'What purpose?', body: 'Verse 28 ends on God’s “purpose” without saying what it is. Verse 29 answers it.' },
          },
        ],
      },
      {
        n: 29,
        text: 'For those God foreknew, He also predestined to be conformed to the image of His Son, so that He would be the firstborn among many brothers.',
        marks: [
          {
            phrase: 'conformed to the image of His Son',
            style: 'highlight',
            note: { title: 'Image and firstborn, together again', body: 'Paul pairs these two ideas again in Colossians: the Son is “the image of the invisible God, the firstborn over all creation.”', cites: [at('Colossians 1:15', 'Colossians', 1, 15)] },
          },
          {
            phrase: 'firstborn',
            style: 'circle',
            note: {
              title: 'Prōtotokos',
              body: 'Greek for firstborn. The Greek Old Testament uses the same word in Psalm 89, where God says of David, the youngest son: “I will indeed appoint him as My firstborn.” Firstborn can be a rank God gives, not only a birth order.',
              cites: [at('Psalm 89:27', 'Psalms', 89, 27)],
            },
          },
          {
            phrase: 'many brothers',
            style: 'underline',
            note: { title: 'Not a solo heir', body: 'The Firstborn shares His inheritance. “Jesus is not ashamed to call them brothers.”', cites: [at('Hebrews 2:11', 'Hebrews', 2, 11)] },
          },
        ],
      },
      {
        n: 30,
        text: 'And those He predestined, He also called; those He called, He also justified; those He justified, He also glorified.',
        marks: [
          {
            phrase: 'He also glorified',
            style: 'circle',
            note: { title: 'Already done', body: 'Paul puts “glorified” in the past tense (the Greek aorist), as if it has already happened. From God’s side, His family is as good as home.' },
          },
        ],
      },
    ],
    threadTitle: 'Follow the word back',
    threadSub: '“Firstborn” carried weight long before Paul. Again and again in Scripture, the expected heir is passed over, and God gives the blessing to someone else. Paul is pointing to where that pattern ends.',
    finale: 'The One with every right to the inheritance shares it with a whole family. That is the “purpose” of verse 28.',
  },
  title: 'One verse past Romans 8:28, a thread runs back to Genesis',
  verse: {
    text: 'For those God foreknew, He also predestined to be conformed to the image of His Son, so that He would be the firstborn among many brothers.',
    emphasis: 'firstborn among many brothers',
    cite: at('Romans 8:29', 'Romans', 8, 29),
  },
  lede: [
    'Paul calls Christ the firstborn. Read Scripture with that word in mind and a pattern appears: again and again, the expected heir is passed over, and God gives the blessing to someone else.',
    'It happens six times before Paul names where the pattern ends. Many readers know each story on its own but have never seen them side by side.',
  ],
  minutes: 6,
  thread: {
    title: 'The firstborn who wasn’t',
    sub: 'The expected heir → the one God chose',
    rows: [
      { icon: 'altar', from: 'Cain', to: 'Abel', cite: at('Gen 4:4–5', 'Genesis', 4, 4), note: 'God accepts the younger brother’s offering' },
      { icon: 'star', from: 'Ishmael', to: 'Isaac', cite: at('Gen 17:19–21', 'Genesis', 17, 19), note: 'God establishes His covenant with the second son' },
      { icon: 'bowl', from: 'Esau', to: 'Jacob', cite: at('Gen 25:23', 'Genesis', 25, 23), note: '“The older will serve the younger”' },
      { icon: 'sheaf', from: 'Reuben', to: 'Joseph', cite: at('1 Chr 5:1–2', '1 Chronicles', 5, 1), note: 'The birthright goes to Joseph’s sons' },
      { icon: 'hands', from: 'Manasseh', to: 'Ephraim', cite: at('Gen 48:14–19', 'Genesis', 48, 14), note: 'Jacob crosses his hands to bless the younger' },
      { icon: 'crook', from: 'Eliab', to: 'David', cite: at('1 Sam 16:6–13', '1 Samuel', 16, 6), note: 'The youngest son, called in from the sheep' },
    ],
    end: { title: 'Christ, the firstborn among many brothers', cites: [at('Rom 8:29', 'Romans', 8, 29), at('Col 1:15', 'Colossians', 1, 15), at('Heb 2:11', 'Hebrews', 2, 11)] },
  },
  sections: [
    {
      heading: 'A world ordered by birth',
      body: 'In the ancient world the firstborn son came first. He received a double portion and carried the family name forward. Israel’s own law protected that right: “the right of the firstborn belongs to him.” So when Scripture keeps telling stories where the firstborn is passed over, its first readers would have noticed.',
      cites: [at('Deuteronomy 21:17', 'Deuteronomy', 21, 17)],
    },
    {
      heading: 'Six times, God chooses',
      body: 'Cain is the firstborn, but the LORD looks with favor on Abel’s offering. Abraham pleads for Ishmael, but God says His covenant will stand with Isaac. Before the twins are born, God tells Rebekah that the older will serve the younger. Reuben loses the birthright, and it passes to the sons of Joseph. Jacob crosses his hands and blesses Ephraim, the younger, over Manasseh. Samuel looks at Eliab and assumes he is the one, but “the LORD sees the heart,” and He has chosen David, the youngest, still out tending the sheep.',
      cites: [at('Genesis 4:4–5', 'Genesis', 4, 4), at('Genesis 17:18–21', 'Genesis', 17, 18), at('Genesis 25:23', 'Genesis', 25, 23), at('1 Chronicles 5:1–2', '1 Chronicles', 5, 1), at('Genesis 48:14–19', 'Genesis', 48, 14), at('1 Samuel 16:6–13', '1 Samuel', 16, 6)],
    },
    {
      heading: 'A rank, not only a birth order',
      body: 'Then God says something surprising about David, the youngest son: “I will indeed appoint him as My firstborn.” Firstborn can be a place God gives, not only an accident of birth. God had already called Israel, a small nation of slaves, “My firstborn son.”',
      cites: [at('Psalm 89:27', 'Psalms', 89, 27), at('Exodus 4:22', 'Exodus', 4, 22)],
    },
    {
      heading: 'Where the pattern ends',
      body: 'Paul uses the same word for Christ. He is “the firstborn over all creation”: not the first thing God made, since all things were created through Him, but the one who holds first place over all of it. He is the “firstborn from among the dead, so that in all things He may have preeminence.” Here the pattern turns. The true Firstborn does not keep His place to Himself. God’s purpose is to conform us to His image, so that He is the firstborn among many brothers and sisters.',
      cites: [at('Colossians 1:15–18', 'Colossians', 1, 15), at('Romans 8:29', 'Romans', 8, 29)],
    },
    {
      heading: 'What this shows about God',
      body: 'God’s choice has never rested on rank, strength, or who arrived first. He gives by grace. And in Christ He gives the firstborn’s inheritance to people who could never claim it, so that the church is called “the congregation of the firstborn, enrolled in heaven.”',
      cites: [at('Hebrews 12:23', 'Hebrews', 12, 23)],
    },
  ],
  closingQuestion: 'Where has God chosen the unexpected in your life?',
  reflection: {
    place: 'Romans 8',
    text: 'God’s purpose is to make you like His Son, so that Jesus is the firstborn among many brothers and sisters. The chosen Son shares His place with everyone God calls.',
    cite: at('Romans 8:29', 'Romans', 8, 29),
  },
  questions: [
    { label: 'Why does God keep choosing the younger?', prompt: 'Why does God keep choosing the younger son in Genesis? Show me the passages.' },
    { label: 'What does “firstborn over all creation” mean?', prompt: 'What does “firstborn over all creation” mean in Colossians 1:15? Walk me through the Greek and the context.' },
  ],
  steps: [
    {
      id: 'word',
      kind: 'visit',
      tag: 'Word study',
      time: '5 min',
      label: 'Prōtotokos: a rank, not only a birth order',
      detail: 'In Psalm 89:27 God says of David, the youngest son, “I will indeed appoint him as My firstborn.” That changes how Colossians 1:15 reads.',
      path: '/translation',
      state: { strong: 'G4416' },
    },
    {
      id: 'timewalk',
      kind: 'visit',
      tag: 'TimeWalk',
      time: '12 min',
      label: 'What the firstborn stood to inherit',
      detail: 'Deuteronomy 21:17 promised the firstborn a double portion. Step into the world of the patriarchs and see why each reversal would have shocked its first hearers.',
      path: '/timewalk',
      state: { eraId: 'patriarchs' },
    },
    sophiaStep('Where has God chosen the unexpected in your life?', 'where has God chosen the unexpected in my life?'),
  ],
  teach: {
    title: 'The firstborn who wasn’t',
    summary: 'A ready outline for a 45-minute small group, built from this discovery.',
    outline: [
      { step: 'Open: who gets overlooked in our world?', minutes: 5 },
      { step: 'Read Genesis 25:19–34 and 48:8–20 aloud', minutes: 15 },
      { step: 'Trace the six reversals together', minutes: 10 },
      { step: 'Land on Romans 8:29 and Colossians 1:15', minutes: 10 },
      { step: 'Respond: pray for the overlooked', minutes: 5 },
    ],
  },
  reviewed: false,
};

// ================================================================
// Psalm 23: the Shepherd
// ================================================================

export const SHEPHERD: Discovery = {
  id: 'psalm-23',
  card: { ref: 'Psalm 23', title: 'A shepherd-king’s psalm, and the thread it starts', quote: '“The LORD is my shepherd…”' },
  walkthrough: {
    book: 'Psalms',
    chapter: 23,
    label: 'Psalm 23',
    minutes: 7,
    heading: 'You know every line. Read it again as a king’s song.',
    intro: 'David wrote this psalm as a king, in a world where kings called themselves the shepherds of their people. So when Israel’s shepherd-king says “The LORD is my shepherd,” he is naming who really rules.',
    context: {
      heading: 'Where this psalm sits',
      paragraphs: [
        'David knew sheep before he knew thrones. He was the youngest son, out in the fields when Samuel came to anoint him, and for years afterward he lived on the run in the wilderness while King Saul hunted him. We don’t know exactly when he wrote this psalm, but he wrote it as someone who had been both shepherd and hunted.',
        'In the book of Psalms it comes straight after Psalm 22, which opens with “My God, my God, why have You forsaken me?” and just before Psalm 24, which welcomes “the King of Glory.” The cry of abandonment, then the Shepherd, then the King.',
      ],
      cites: [at('1 Samuel 16:11–13', '1 Samuel', 16, 11), at('1 Samuel 23:14', '1 Samuel', 23, 14), at('Psalm 22:1', 'Psalms', 22, 1), at('Psalm 24:7–10', 'Psalms', 24, 7)],
    },
    verses: [
      {
        n: 1,
        text: 'A Psalm of David. The LORD is my shepherd; I shall not want.',
        marks: [
          {
            phrase: 'A Psalm of David',
            style: 'underline',
            note: {
              title: 'The shepherd who became king',
              body: 'David was the youngest son, out tending the sheep when Samuel came. God “took him from the sheepfolds… to be shepherd of His people.”',
              cites: [at('1 Samuel 16:11', '1 Samuel', 16, 11), at('Psalm 78:70–71', 'Psalms', 78, 70)],
            },
          },
          {
            phrase: 'shepherd',
            style: 'circle',
            note: {
              title: 'A royal title, given away',
              body: 'Across the ancient Near East, kings called themselves shepherds. Here the king of Israel hands the title to God: the LORD is the true Shepherd, and David is one of His sheep. Israel prayed the same way: “Hear us, O Shepherd of Israel.”',
              cites: [at('Psalm 80:1', 'Psalms', 80, 1)],
            },
          },
        ],
      },
      { n: 2, text: 'He makes me lie down in green pastures; He leads me beside quiet waters.' },
      {
        n: 3,
        text: 'He restores my soul; He guides me in the paths of righteousness for the sake of His name.',
        marks: [
          {
            phrase: 'for the sake of His name',
            style: 'underline',
            note: { title: 'Why He leads', body: 'Notice who does the verbs: He makes, He leads, He restores, He guides. And He does it for His own name’s sake. His care rests on His character, not on how well the sheep behave.' },
          },
        ],
      },
      {
        n: 4,
        text: 'Even though I walk through the valley of the shadow of death, I will fear no evil, for You are with me; Your rod and Your staff, they comfort me.',
        marks: [
          {
            phrase: 'the valley of the shadow of death',
            style: 'highlight',
            note: { title: 'Deep darkness', body: 'The Hebrew word (tsalmaveth) can mean the shadow of death or simply the deepest darkness. The path God leads through can still be dark.' },
          },
          {
            phrase: 'You are with me',
            style: 'circle',
            note: { title: 'From “He” to “You”', body: 'Until now David has spoken about God: He leads, He restores. In the dark valley he turns and speaks to Him directly. The closest words in the psalm come in its darkest place.' },
          },
        ],
      },
      {
        n: 5,
        text: 'You prepare a table before me in the presence of my enemies. You anoint my head with oil; my cup overflows.',
        marks: [
          {
            phrase: 'You prepare a table before me',
            style: 'highlight',
            note: { title: 'From shepherd to host', body: 'The picture changes. God is now the host who welcomes David to His table, and in the ancient world a host was bound to protect his guest. The enemies can only watch.' },
          },
        ],
      },
      {
        n: 6,
        text: 'Surely goodness and mercy will follow me all the days of my life, and I will dwell in the house of the LORD forever.',
        marks: [
          {
            phrase: 'will follow me',
            style: 'circle',
            note: { title: 'Pursued by goodness', body: 'The Hebrew verb (radaph) usually means to chase or pursue, often of enemies. Here the ones in pursuit are God’s goodness and mercy, His chesed, His loyal covenant love.' },
          },
        ],
      },
    ],
    threadTitle: 'Follow the Shepherd forward',
    threadSub: 'David calls God his Shepherd. Scripture keeps that thread running: Israel’s shepherds fail, God promises to shepherd His people Himself, and Jesus steps into the role.',
    finale: 'The Shepherd David sang about came looking for His sheep Himself, and laid down His life for them.',
  },
  title: 'The king who called God his Shepherd',
  verse: { text: 'The LORD is my shepherd; I shall not want.', emphasis: 'my shepherd', cite: at('Psalm 23:1', 'Psalms', 23, 1) },
  lede: [
    'David wrote these words as a king, in a world where kings called themselves shepherds. The shepherd-king of Israel names the LORD as his Shepherd.',
    'Follow that word through Scripture and the thread keeps going: shepherds who fail, a promise that God Himself will come, and a Shepherd who lays down His life.',
  ],
  minutes: 6,
  thread: {
    title: 'The Shepherd thread',
    sub: 'From Jacob’s blessing to the throne of the Lamb',
    rows: [
      { icon: 'crook', to: 'Jacob', cite: at('Gen 48:15', 'Genesis', 48, 15), note: '“The God who has been my shepherd all my life”' },
      { icon: 'crown', to: 'David', cite: at('Ps 78:70–72', 'Psalms', 78, 70), note: 'Taken from the sheepfolds to shepherd God’s people' },
      { icon: 'broken', to: 'Israel’s shepherds', cite: at('Ezek 34:2', 'Ezekiel', 34, 2), note: '“Woe to the shepherds of Israel, who only feed themselves!”' },
      { icon: 'search', to: 'The LORD', cite: at('Ezek 34:11', 'Ezekiel', 34, 11), note: '“I Myself will search for My flock and seek them out.”' },
      { icon: 'cross', to: 'Jesus', cite: at('John 10:11', 'John', 10, 11), note: '“The good shepherd lays down His life for the sheep.”' },
      { icon: 'water', to: 'The Lamb', cite: at('Rev 7:17', 'Revelation', 7, 17), note: '“The Lamb in the center of the throne will be their shepherd.”' },
    ],
    end: { title: 'Christ, the Good Shepherd', cites: [at('John 10:11', 'John', 10, 11), at('Heb 13:20', 'Hebrews', 13, 20), at('1 Pet 5:4', '1 Peter', 5, 4)] },
  },
  sections: [
    {
      heading: 'A king’s title',
      body: 'In David’s world, kings called themselves the shepherds of their people. David knew the job firsthand. He was the youngest son, out tending the sheep when Samuel came to anoint him, and God “took him from the sheepfolds… to be shepherd of His people.” So when this king writes “The LORD is my shepherd,” he is placing himself among the sheep.',
      cites: [at('1 Samuel 16:11', '1 Samuel', 16, 11), at('Psalm 78:70–72', 'Psalms', 78, 70)],
    },
    {
      heading: 'Almost every verb is God’s',
      body: 'He makes me lie down. He leads me. He restores my soul. He guides me. The sheep does very little in this psalm. And God guides “for the sake of His name”: His care rests on who He is.',
      cites: [at('Psalm 23:1–3', 'Psalms', 23, 1)],
    },
    {
      heading: 'From “He” to “You”',
      body: 'In the valley of deepest darkness, David stops speaking about God and speaks to Him: “for You are with me.” Then the picture changes to a host preparing a table, and the psalm ends with goodness and mercy pursuing David home.',
      cites: [at('Psalm 23:4–6', 'Psalms', 23, 4)],
    },
    {
      heading: 'Failed shepherds, and a promise',
      body: 'Later, Israel’s kings and leaders became the shepherds who “only feed themselves.” God’s answer through Ezekiel is striking: “I Myself will search for My flock and seek them out.” And then: “I will appoint over them one shepherd, My servant David.” David had been dead for centuries. God was promising a King to come.',
      cites: [at('Ezekiel 34:2', 'Ezekiel', 34, 2), at('Ezekiel 34:11–15', 'Ezekiel', 34, 11), at('Ezekiel 34:23', 'Ezekiel', 34, 23)],
    },
    {
      heading: 'The Shepherd arrives',
      body: 'Jesus takes the title for Himself: “I am the good shepherd. The good shepherd lays down His life for the sheep.” The New Testament calls Him “that great Shepherd of the sheep” and “the Chief Shepherd.” And in Revelation, “the Lamb in the center of the throne will be their shepherd.”',
      cites: [at('John 10:11–14', 'John', 10, 11), at('Hebrews 13:20', 'Hebrews', 13, 20), at('1 Peter 5:4', '1 Peter', 5, 4), at('Revelation 7:17', 'Revelation', 7, 17)],
    },
    {
      heading: 'What this shows about God',
      body: 'God does not hand His people to others and step back. When the shepherds failed, He came Himself, as the Shepherd who became the Lamb.',
    },
  ],
  closingQuestion: 'Where has God been your Shepherd in a dark valley?',
  reflection: {
    place: 'Psalm 23',
    text: 'David the king calls the LORD his Shepherd. Almost every verb belongs to God: He leads, restores, and guides, for the sake of His name.',
    cite: at('Psalm 23:1–3', 'Psalms', 23, 1),
  },
  questions: [
    { label: 'Why does David call God a shepherd?', prompt: 'Why does David, a king, call God his shepherd in Psalm 23? What would that have meant then?' },
    { label: 'What does Ezekiel 34 promise?', prompt: 'What does God promise in Ezekiel 34, and how does Jesus fulfill it in John 10?' },
  ],
  steps: [
    {
      id: 'word',
      kind: 'visit',
      tag: 'Word study',
      time: '5 min',
      label: 'Radaph: followed, or pursued?',
      detail: 'Psalm 23:6 uses a verb often used of enemies giving chase. Here God’s goodness and mercy are the ones in pursuit.',
      path: '/translation',
      state: { strong: 'H7291' },
    },
    {
      id: 'timewalk',
      kind: 'visit',
      tag: 'TimeWalk',
      time: '12 min',
      label: 'The shepherd-king’s world',
      detail: 'David went from the sheepfolds of Bethlehem to the throne in Jerusalem. Step into the united kingdom, the world this psalm was written in.',
      path: '/timewalk',
      state: { eraId: 'united' },
    },
    sophiaStep('Where has God been your Shepherd in a dark valley?', 'where has God been my Shepherd in a dark valley?'),
  ],
  teach: {
    title: 'The Shepherd King',
    summary: 'A ready outline for a 45-minute small group, built from this discovery.',
    outline: [
      { step: 'Open: who has shepherded you well?', minutes: 5 },
      { step: 'Read Psalm 23 aloud, slowly', minutes: 10 },
      { step: 'Notice that almost every verb is God’s', minutes: 10 },
      { step: 'Trace the thread: Ezekiel 34 and John 10', minutes: 15 },
      { step: 'Respond: pray Psalm 23 together', minutes: 5 },
    ],
  },
  reviewed: false,
};

// ================================================================
// John 3: lifted up
// ================================================================

export const LIFTED_UP: Discovery = {
  id: 'john-3',
  card: { ref: 'John 3:14–16', title: 'What Jesus pointed to two verses before John 3:16', quote: '“For God so loved the world…”' },
  walkthrough: {
    book: 'John',
    chapter: 3,
    label: 'John 3:14–16',
    minutes: 7,
    heading: 'You know verse 16. Start two verses earlier.',
    intro: 'Just before the most famous verse in the Bible, Jesus points Nicodemus to a strange story from Numbers. Verse 16 is explaining it.',
    context: {
      heading: 'A conversation at night',
      paragraphs: [
        'Nicodemus is a Pharisee and a member of the Jewish ruling council. He comes to Jesus at night and opens with respect: “Rabbi, we know that You are a teacher who has come from God.” Jesus answers that no one can see the kingdom of God unless he is born again, and Nicodemus, one of the most learned men in Israel, can only ask, “How can this be?”',
        '“You are Israel’s teacher,” Jesus replies, “and you do not understand these things?” So He turns to a story from Israel’s own Scriptures, one Nicodemus would have known well: the bronze snake Moses lifted up in the wilderness.',
      ],
      cites: [at('John 3:1–10', 'John', 3, 1), at('Numbers 21:4–9', 'Numbers', 21, 4)],
    },
    verses: [
      {
        n: 14,
        text: 'Just as Moses lifted up the snake in the wilderness, so the Son of Man must be lifted up,',
        marks: [
          {
            phrase: 'Moses lifted up the snake in the wilderness',
            style: 'underline',
            note: {
              title: 'Numbers 21',
              body: 'Israel grumbled against God, and venomous snakes came among them. God told Moses to set a bronze snake on a pole: “When anyone who is bitten looks at it, he will live.”',
              cites: [at('Numbers 21:4–9', 'Numbers', 21, 4)],
            },
          },
          {
            phrase: 'must be lifted up',
            style: 'circle',
            note: {
              title: 'Lifted up',
              body: 'John’s word (hypsoō) means both raised up on a cross and exalted. Jesus says it again: “when I am lifted up from the earth, I will draw everyone to Myself.” John adds that He said this to show the kind of death He would die.',
              cites: [at('John 12:32–33', 'John', 12, 32)],
            },
          },
        ],
      },
      {
        n: 15,
        text: 'that everyone who believes in Him may have eternal life.',
        marks: [
          {
            phrase: 'everyone who believes in Him',
            style: 'highlight',
            note: { title: 'Look, and live', body: 'In the wilderness, healing came by looking, not by doing. Believing in Jesus is the same kind of act: turning to look at the One God has lifted up.', cites: [at('Numbers 21:9', 'Numbers', 21, 9)] },
          },
        ],
      },
      {
        n: 16,
        text: 'For God so loved the world that He gave His one and only Son, that everyone who believes in Him shall not perish but have eternal life.',
        marks: [
          {
            phrase: 'so loved',
            style: 'circle',
            note: { title: '“So” means “in this way”', body: 'The Greek word (houtōs) usually means “in this way.” Verse 16 isn’t only saying how much God loved the world, but how: by giving His Son, lifted up like the snake on the pole.' },
          },
          {
            phrase: 'His one and only Son',
            style: 'underline',
            note: { title: 'An echo of Abraham', body: 'God once said to Abraham, “Take your son, your only son Isaac, whom you love.” Abraham answered, “God Himself will provide the lamb.” What God stopped Abraham from doing, He did Himself.', cites: [at('Genesis 22:2', 'Genesis', 22, 2), at('Genesis 22:8', 'Genesis', 22, 8)] },
          },
        ],
      },
      { n: 17, context: true, text: 'For God did not send His Son into the world to condemn the world, but to save the world through Him.' },
    ],
    threadTitle: 'Look and live',
    threadSub: 'Jesus reaches back to a bronze snake on a pole. Follow the thread and Scripture keeps calling people to look to God and live.',
    finale: 'The sign in the wilderness pointed past itself. Look to the One God lifted up, and live.',
  },
  title: 'Two verses before John 3:16, a snake on a pole',
  verse: {
    text: 'Just as Moses lifted up the snake in the wilderness, so the Son of Man must be lifted up, that everyone who believes in Him may have eternal life.',
    emphasis: 'the Son of Man must be lifted up',
    cite: at('John 3:14–15', 'John', 3, 14),
  },
  lede: [
    'Just before the most famous verse in the Bible, Jesus reaches back to Numbers 21, where God told Moses to lift a bronze snake on a pole. Anyone who was bitten and looked at it lived.',
    'Verse 16 explains it. “God so loved the world” means God loved it in this way: He lifted up His Son for the world to look to.',
  ],
  minutes: 6,
  thread: {
    title: 'Look and live',
    sub: 'From a bronze snake to the cross',
    rows: [
      { icon: 'pole', to: 'The bronze snake', cite: at('Num 21:8–9', 'Numbers', 21, 8), note: '“When anyone who is bitten looks at it, he will live.”' },
      { icon: 'broken', to: 'Hezekiah', cite: at('2 Kgs 18:4', '2 Kings', 18, 4), note: 'The snake became an idol, so Hezekiah broke it to pieces' },
      { icon: 'globe', to: 'Isaiah', cite: at('Isa 45:22', 'Isaiah', 45, 22), note: '“Turn to Me and be saved, all the ends of the earth.”' },
      { icon: 'eye', to: 'Zechariah', cite: at('Zech 12:10', 'Zechariah', 12, 10), note: '“They will look on Me, the One they have pierced.”' },
      { icon: 'cross', to: 'The cross', cite: at('John 19:37', 'John', 19, 37), note: '“They will look on the One they have pierced.”' },
      { icon: 'sun', to: 'The race', cite: at('Heb 12:2', 'Hebrews', 12, 2), note: '“Let us fix our eyes on Jesus.”' },
    ],
    end: { title: 'Christ, lifted up', cites: [at('John 3:14–15', 'John', 3, 14), at('John 12:32', 'John', 12, 32)] },
  },
  sections: [
    {
      heading: 'A strange story to choose',
      body: 'In Numbers 21, Israel grumbles against God and Moses, and venomous snakes come among the people. When they confess, God does not remove the snakes. He tells Moses to make a bronze snake and set it on a pole: “When anyone who is bitten looks at it, he will live.”',
      cites: [at('Numbers 21:4–9', 'Numbers', 21, 4)],
    },
    {
      heading: 'Look, and live',
      body: 'There was nothing to do but look. No sacrifice, no climb, no proof of worthiness. God provided the remedy for the very people who had rebelled against Him, and all they had to do was turn their eyes to it.',
      cites: [at('Numbers 21:9', 'Numbers', 21, 9)],
    },
    {
      heading: 'Lifted up',
      body: 'Jesus says the Son of Man “must be lifted up” the same way. John’s word (hypsoō) means both raised up on a cross and exalted in glory, and Jesus keeps returning to it: “When I am lifted up from the earth, I will draw everyone to Myself.” John explains: “He said this to indicate the kind of death He was going to die.”',
      cites: [at('John 8:28', 'John', 8, 28), at('John 12:32–33', 'John', 12, 32)],
    },
    {
      heading: 'In this way God loved',
      body: '“For God so loved the world” follows straight on. The word “so” (houtōs) usually means “in this way.” This is how God loved the world: He gave His one and only Son. The words echo Genesis 22, where God tells Abraham, “Take your son, your only son Isaac, whom you love,” and Abraham answers, “God Himself will provide the lamb.”',
      cites: [at('John 3:16', 'John', 3, 16), at('Genesis 22:2–8', 'Genesis', 22, 2)],
    },
    {
      heading: 'When the sign becomes the thing',
      body: 'Centuries later the bronze snake had become an object of worship, and King Hezekiah “demolished the bronze snake called Nehushtan that Moses had made.” The sign was never the Savior. It pointed past itself, to God.',
      cites: [at('2 Kings 18:4', '2 Kings', 18, 4)],
    },
    {
      heading: 'What this shows about God',
      body: 'God provides the remedy Himself, for people who have turned against Him, and asks only that they look. “Turn to Me and be saved, all the ends of the earth; for I am God, and there is no other.”',
      cites: [at('Isaiah 45:22', 'Isaiah', 45, 22)],
    },
  ],
  closingQuestion: 'What are you looking to for life right now?',
  reflection: {
    place: 'John 3',
    text: 'God’s love has a shape: He lifted up His Son, so that everyone who looks to Him in faith may live.',
    cite: at('John 3:16', 'John', 3, 16),
  },
  questions: [
    { label: 'Why did Jesus mention the bronze snake?', prompt: 'Why did Jesus mention the bronze snake from Numbers 21 in John 3? Walk me through the connection.' },
    { label: 'What does “so loved” really mean?', prompt: 'In John 3:16, does “so loved” mean “so much” or “in this way”? Show me the Greek.' },
  ],
  steps: [
    {
      id: 'word',
      kind: 'visit',
      tag: 'Word study',
      time: '5 min',
      label: 'Hypsoō: lifted up on a cross, lifted up in glory',
      detail: 'John uses one word for both. Trace it through John 3, 8 and 12 and see how Jesus spoke about His own death.',
      path: '/translation',
      state: { strong: 'G5312' },
    },
    {
      id: 'timewalk',
      kind: 'visit',
      tag: 'TimeWalk',
      time: '12 min',
      label: 'Israel in the wilderness',
      detail: 'Forty years of manna, complaint, and God’s patience. Step into the world of Numbers 21, the story Jesus pointed Nicodemus to.',
      path: '/timewalk',
      state: { eraId: 'exodus' },
    },
    sophiaStep('What are you looking to for life right now?', 'what am I looking to for life right now, instead of God?'),
  ],
  teach: {
    title: 'Look and Live',
    summary: 'A ready outline for a 45-minute small group, built from this discovery.',
    outline: [
      { step: 'Open: what do people look to for rescue?', minutes: 5 },
      { step: 'Read Numbers 21:4–9 aloud', minutes: 10 },
      { step: 'Read John 3:1–17 and find the link', minutes: 15 },
      { step: 'Trace “lifted up” in John 8:28 and 12:32', minutes: 10 },
      { step: 'Respond: look to Christ in prayer', minutes: 5 },
    ],
  },
  reviewed: false,
};

/** The three starter passages, in the order the welcome shows them */
export const DISCOVERIES: Discovery[] = [FIRSTBORN, SHEPHERD, LIFTED_UP];

export function discoveryById(id: string | null | undefined): Discovery | undefined {
  return DISCOVERIES.find(d => d.id === id);
}

// ---- The passage they chose on their first visit ----

const FIRST_PASSAGE_KEY = 'wl-first-passage';
const FIRST_PASSAGE_AT_KEY = 'wl-first-passage-at';

export function getFirstPassage(): string | null {
  try {
    return localStorage.getItem(FIRST_PASSAGE_KEY);
  } catch {
    return null;
  }
}

/** Their pick, or 'skipped' if they went straight to Home */
export function setFirstPassage(id: string) {
  try {
    localStorage.setItem(FIRST_PASSAGE_KEY, id);
    localStorage.setItem(FIRST_PASSAGE_AT_KEY, new Date().toISOString());
  } catch {
    /* ignore */
  }
}

/** Did they pick their first passage today? ("Revisit your discovery" shows only then) */
export function pickedFirstPassageToday(now = new Date()): boolean {
  try {
    const at = localStorage.getItem(FIRST_PASSAGE_AT_KEY);
    return !!at && new Date(at).toDateString() === now.toDateString();
  } catch {
    return false;
  }
}

// ---- The 30-day plan: day 1 is the day they first saw it ----

const JOURNEY_KEY = 'wl-discovery-journey';

/** Today's day of the shared 30-day plan (see deepDivePlan.ts) */
export function journeyDay(totalDays: number, now = new Date()): number {
  try {
    const raw = localStorage.getItem(JOURNEY_KEY);
    const saved: Record<string, string> = raw ? JSON.parse(raw) : {};
    let start = saved.plan;
    if (!start) {
      start = now.toISOString();
      localStorage.setItem(JOURNEY_KEY, JSON.stringify({ ...saved, plan: start }));
    }
    const a = new Date(start);
    const days = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000);
    return Math.min(totalDays, Math.max(1, days + 1));
  } catch {
    return 1;
  }
}

/** Show the teaching outline to people who lead or are preparing to */
export function wantsTeaching(quiz: { currentSeason?: string | null; communityPreference?: string | null }): boolean {
  return quiz.currentSeason === 'ministry_preparation' || quiz.communityPreference === 'group_leader';
}
