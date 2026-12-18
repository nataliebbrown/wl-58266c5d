// ============ Living whole: the guided practices ============
//
// One practice for each of the five areas that grow from knowing God. Each begins with a truth
// about Him and ends by asking what the practice showed of Him (the "reveals-god" step, which can
// add to their Portraits of God and light their constellation).
//
// DRAFT: hand-written, for review (docs/wholeness-review.md). Scripture is the Berean Standard Bible.

import type { GuidedPractice, GuidedStep } from '@/lib/today/guided';
import { SMALL_PRACTICES } from './content/smallPractices';
import { CHURCH_GUIDES } from './content/church';
import { NEIGHBOR_IDEAS } from './content/neighbor';
import { prayedFor, type Person } from './people';

/** The closing step every practice shares: back to the root */
const revealsGod = (prompt = 'What did this show you about God?', hint = 'However small. You can add it to your Portraits of God.'): GuidedStep => ({
  id: 'reveals-god',
  kind: 'reveals-god',
  title: 'Back to God',
  prompt,
  hint,
  placeholder: 'God is…',
});

// ---- Body: Evening wind-down ----

/** A night prayer for each day of the week (Sunday first) */
const NIGHT_PRAYERS = [
  'Lord, this was Your day before it was mine. Thank You for every good gift in it. I give You what I didn’t finish and rest in what You have finished. Amen.',
  'Father, You neither slumber nor sleep. Keep watch over me and those I love tonight, and let me wake to Your mercies, new in the morning. Amen.',
  'Keep watch, dear Lord, with those who work, or watch, or weep this night, and give Your angels charge over those who sleep. Tend the sick, give rest to the weary, bless the dying, soothe the suffering, pity the afflicted, shield the joyous; and all for Your love’s sake. Amen.',
  'Jesus, You calmed the storm with a word. Speak peace over my mind tonight. What I can’t carry, I lay down with You. Amen.',
  'Holy Spirit, search my heart before I sleep. Where I have loved well, thank You. Where I have not, forgive me, and teach me tomorrow. Amen.',
  'God of all comfort, the week has been long. Hold me in Your rest tonight, and let my body sleep as a gift from Your hand. Amen.',
  'Father, tomorrow is Yours already. I let go of today, I trust You with tomorrow, and I rest in You tonight. Amen.',
];

function windDown(now: Date): GuidedPractice {
  return {
    id: 'wind-down',
    name: 'Evening wind-down',
    intro: '“He gives sleep to His beloved” (Psalm 127:2). Rest is a gift we receive, not something we earn. Put the day down with God, hand Him tomorrow, and let your body rest. About 8 minutes.',
    activity: 'practice',
    closing: '“I will lie down and sleep in peace, for You alone, O LORD, make me dwell in safety.” Psalm 4:8. Goodnight.',
    steps: [
      {
        id: 'put-down',
        kind: 'pause',
        title: 'Put the day down',
        prompt: 'Set your phone aside, or face down, after this.',
        hint: 'Let your shoulders drop. Breathe slowly. The day is over, and God is still here.',
        seconds: 30,
      },
      revealsGod('Where did you see God today, and what did it show you of Him?', 'A kindness, a provision, a quiet moment. You can add it to your Portraits of God.'),
      {
        id: 'tomorrow',
        kind: 'write',
        title: 'Hand Him tomorrow',
        prompt: 'What are you carrying into tomorrow? Give it to Him.',
        hint: 'Name it, then leave it with Him for the night.',
        placeholder: 'Lord, I give You…',
        verse: { text: 'Therefore do not worry about tomorrow, for tomorrow will worry about itself. Today has enough trouble of its own.', reference: 'Matthew 6:34' },
      },
      {
        id: 'breathe',
        kind: 'pause',
        title: 'Rest',
        prompt: 'Breathe slowly with this verse.',
        hint: 'Breathe in: “I will lie down and sleep in peace.” Breathe out: “You alone make me dwell in safety.”',
        verse: { text: 'I will lie down and sleep in peace, for You alone, O LORD, make me dwell in safety.', reference: 'Psalm 4:8' },
        seconds: 60,
      },
      {
        id: 'night-prayer',
        kind: 'read',
        title: 'A night prayer',
        prompt: 'Pray this, slowly, as your own.',
        body: NIGHT_PRAYERS[now.getDay()],
      },
    ],
  };
}

// ---- Mind: Whatever is true ----

const PHIL_4_8 = 'Finally, brothers, whatever is true, whatever is honorable, whatever is right, whatever is pure, whatever is lovely, whatever is admirable, if anything is excellent or praiseworthy, think on these things.';

/** The eight words of Philippians 4:8, each first a truth about God */
const WORDS: { word: string; god: string; verse: { text: string; reference: string }; notice: string }[] = [
  { word: 'True', god: 'God is true. Jesus is the truth itself, and every word of His holds.', verse: { text: 'I am the way and the truth and the life.', reference: 'John 14:6' }, notice: 'Where did you meet something true today? Something you could rely on, or a truth that steadied you?' },
  { word: 'Honorable', god: 'God is honourable. Splendour and majesty surround Him, and He is worthy of all honour.', verse: { text: 'Splendor and majesty are before Him; strength and beauty fill His sanctuary.', reference: 'Psalm 96:6' }, notice: 'Where did you see something honourable today: someone acting with integrity, or worth respecting?' },
  { word: 'Right', god: 'God is right. All His ways are just, and He never does wrong.', verse: { text: 'He is the Rock, His work is perfect; all His ways are just. A God of faithfulness without injustice, righteous and upright is He.', reference: 'Deuteronomy 32:4' }, notice: 'Where did you see something right today: justice done, a wrong put right, a fair choice?' },
  { word: 'Pure', god: 'God is pure. His words are flawless, with nothing false or mixed in them.', verse: { text: 'The words of the LORD are flawless, like silver refined in a furnace, like gold purified sevenfold.', reference: 'Psalm 12:6' }, notice: 'Where did you see something pure today: simple goodness, an honest motive, something unspoiled?' },
  { word: 'Lovely', god: 'God is lovely. Beauty begins with Him, and the psalmist longed just to gaze at it.', verse: { text: 'One thing I have asked of the LORD; this is what I desire: to dwell in the house of the LORD all the days of my life, to gaze on the beauty of the LORD and seek Him in His temple.', reference: 'Psalm 27:4' }, notice: 'Where did you see something lovely today: in creation, in a person, in a moment?' },
  { word: 'Admirable', god: 'God is admirable. Everything He does is splendid, and His goodness lasts.', verse: { text: 'Splendid and majestic is His work; His righteousness endures forever.', reference: 'Psalm 111:3' }, notice: 'What did you admire today: in someone’s character, or in something God made?' },
  { word: 'Excellent', god: 'God is excellent. His name is majestic in all the earth.', verse: { text: 'O LORD, our Lord, how majestic is Your name in all the earth!', reference: 'Psalm 8:1' }, notice: 'Where did you see excellence today: something done well, with care and skill?' },
  { word: 'Praiseworthy', god: 'God is worthy of all praise. There is no end to His greatness.', verse: { text: 'Great is the LORD and greatly to be praised; His greatness is unsearchable.', reference: 'Psalm 145:3' }, notice: 'What is worth praising God for today? Name it and thank Him.' },
];

function whateverTrue(now: Date): GuidedPractice {
  const day = Math.floor(new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() / 86_400_000);
  const w = WORDS[day % WORDS.length];
  return {
    id: 'whatever-true',
    name: 'Whatever is true',
    intro: `“${PHIL_4_8}” Philippians 4:8. One word a day, starting with how God is that first. Today: ${w.word.toLowerCase()}. About 4 minutes.`,
    activity: 'practice',
    closing: '“Think on these things.” Tomorrow, the next word.',
    steps: [
      {
        id: 'god-first',
        kind: 'read',
        title: `Whatever is ${w.word.toLowerCase()}`,
        prompt: w.god,
        verse: w.verse,
      },
      {
        id: 'notice',
        kind: 'write',
        title: 'Notice',
        prompt: w.notice,
        placeholder: 'Today I saw…',
      },
      revealsGod(),
    ],
  };
}

// ---- Heart: Lament ----

const LAMENT: GuidedPractice = {
  id: 'lament',
  name: 'Lament',
  intro: 'A third of the Psalms are laments: honest prayers that bring grief, anger and confusion to God instead of hiding them from Him. This one follows Psalm 13. Take as long as you need. If you are in danger or thinking about harming yourself, please contact emergency services or a crisis line now.',
  activity: 'practice',
  closing: '“Trust in Him at all times, O people; pour out your hearts before Him. God is our refuge.” Psalm 62:8. He heard every word.',
  steps: [
    {
      id: 'turn',
      kind: 'write',
      title: 'Turn to God',
      prompt: 'Speak to Him directly. Start with “How long, O LORD?” if it helps.',
      hint: 'Lament is still prayer. You’re turning toward Him, not away.',
      placeholder: 'Lord…',
      verse: { text: 'How long, O LORD? Will You forget me forever? How long will You hide Your face from me?', reference: 'Psalm 13:1' },
    },
    {
      id: 'tell',
      kind: 'write',
      title: 'Tell Him what’s wrong',
      prompt: 'Say it honestly: what hurts, what’s unfair, what you don’t understand.',
      hint: 'You don’t need to tidy it up. He can hold all of it.',
      verse: { text: 'How long must I wrestle in my soul, with sorrow in my heart each day?', reference: 'Psalm 13:2' },
    },
    {
      id: 'ask',
      kind: 'write',
      title: 'Ask',
      prompt: 'What do you need from Him? Ask plainly.',
      placeholder: 'God, I need…',
      verse: { text: 'Consider me and respond, O LORD my God.', reference: 'Psalm 13:3' },
    },
    {
      id: 'trust',
      kind: 'write',
      title: 'Choose to trust',
      prompt: 'Even now, what do you know about Him?',
      hint: 'Sometimes trust is only “I will”. That is enough.',
      verse: { text: 'But I have trusted in Your loving devotion; my heart will rejoice in Your salvation.', reference: 'Psalm 13:5' },
    },
    revealsGod('Even here, what is true of God?', 'If you can praise Him, do. If you can’t yet, that is allowed: Psalm 88 ends in the dark and is still Scripture.'),
  ],
};

// ---- Money: A money moment with God ----

const MONEY_MOMENT: GuidedPractice = {
  id: 'money-moment',
  name: 'A money moment with God',
  intro: '“The earth is the LORD’s, and the fullness thereof” (Psalm 24:1). Everything we have is His, and He knows what we need. Five minutes a week to bring money to Him: no numbers, just your heart.',
  activity: 'practice',
  closing: '“And my God will supply all your needs according to His glorious riches in Christ Jesus.” Philippians 4:19',
  steps: [
    {
      id: 'provided',
      kind: 'write',
      title: 'His provision',
      prompt: 'What has God provided this week?',
      hint: 'Big or small: work, a meal, a gift, a need met.',
      placeholder: 'This week He gave…',
      verse: { text: 'And my God will supply all your needs according to His glorious riches in Christ Jesus.', reference: 'Philippians 4:19' },
    },
    {
      id: 'worry',
      kind: 'write',
      title: 'Your worries',
      prompt: 'Where is your heart anxious about money? Hand it to Him.',
      hint: 'If debts or bills feel unmanageable, free, trustworthy debt advice can help. You don’t have to carry it alone.',
      placeholder: 'Father, I’m worried about…',
      verse: { text: 'Your heavenly Father knows that you need them. But seek first the kingdom of God and His righteousness, and all these things will be added unto you.', reference: 'Matthew 6:32–33' },
    },
    {
      id: 'enough',
      kind: 'write',
      title: 'Enough',
      prompt: 'What do you already have that you could thank Him for?',
      hint: 'Contentment isn’t having everything. It’s knowing He is with you. “I have learned to be content regardless of my circumstances” (Philippians 4:11).',
      verse: { text: 'Keep your lives free from the love of money and be content with what you have, for God has said: “Never will I leave you, never will I forsake you.”', reference: 'Hebrews 13:5' },
    },
    {
      id: 'bless',
      kind: 'write',
      title: 'Open hands',
      prompt: 'Who could you bless this week?',
      hint: 'Generosity isn’t only money: time, a meal, help, attention.',
      verse: { text: 'Each one should give what he has decided in his heart to give, not out of regret or compulsion. For God loves a cheerful giver.', reference: '2 Corinthians 9:7' },
    },
    revealsGod('What does this show you about God as your provider?'),
  ],
};

// ---- Relationships: Relational examen ----

const RELATIONAL_EXAMEN: GuidedPractice = {
  id: 'relational-examen',
  name: 'Relational examen',
  intro: '“We love because He first loved us” (1 John 4:19). Look back on your week with the people God has given you: family, friends, church, neighbours. About 8 minutes.',
  activity: 'practice',
  closing: '“As I have loved you, so you also must love one another.” John 13:34',
  steps: [
    {
      id: 'thank',
      kind: 'write',
      title: 'Give thanks',
      prompt: 'Thank God for the people in your life this week. Name them.',
      verse: { text: 'I thank my God every time I remember you.', reference: 'Philippians 1:3' },
    },
    {
      id: 'loved',
      kind: 'write',
      title: 'Where you loved well',
      prompt: 'Where did you love well this week? Thank Him for His help.',
    },
    {
      id: 'failed',
      kind: 'write',
      title: 'Where you fell short',
      prompt: 'Where did you fail to love? Tell Him, and receive His forgiveness.',
      hint: 'Grace, not shame. He is faithful to forgive.',
      verse: { text: 'If we confess our sins, He is faithful and just to forgive us our sins and to cleanse us from all unrighteousness.', reference: '1 John 1:9' },
    },
    {
      id: 'step',
      kind: 'write',
      title: 'One step',
      prompt: 'Who needs something from you this week? An apology, a call, your time?',
      placeholder: 'This week I will…',
    },
    revealsGod('What did this show you about how God loves?'),
  ],
};

/** A Living whole practice, as it is today (some change with the day) */
export function wholenessGuide(id: string, now = new Date()): GuidedPractice | undefined {
  switch (id) {
    case 'wind-down':
      return windDown(now);
    case 'whatever-true':
      return whateverTrue(now);
    case 'lament':
      return LAMENT;
    case 'money-moment':
      return MONEY_MOMENT;
    case 'relational-examen':
      return RELATIONAL_EXAMEN;
    case 'serve':
      return withNeighborIdeas(SMALL_PRACTICES.find(p => p.id === 'serve'), now);
    default:
      return [...SMALL_PRACTICES, ...CHURCH_GUIDES].find(p => p.id === id && id !== 'pray-for-person');
  }
}

/** Loving your neighbor, with a few ideas (a different handful each day) under "choose an act" */
function withNeighborIdeas(serve: GuidedPractice | undefined, now: Date): GuidedPractice | undefined {
  if (!serve) return undefined;
  const day = Math.floor(now.getTime() / 86_400_000);
  const settings = ['home', 'work', 'street', 'church', 'hard'] as const;
  const ideas = settings.map((s, i) => {
    const pool = NEIGHBOR_IDEAS.filter(x => x.setting === s);
    return pool.length ? pool[(day + i) % pool.length].text : '';
  }).filter(Boolean);
  return { ...serve, steps: serve.steps.map(s => (s.id === 'act' ? { ...s, ideas } : s)) };
}

/** "Pray for them now": a couple of minutes for one person */
export function prayForPerson(person: Person): GuidedPractice | undefined {
  const base = SMALL_PRACTICES.find(p => p.id === 'pray-for-person');
  if (!base) return undefined;
  const fill = (s?: string) => s?.split('{name}').join(person.name);
  return {
    ...base,
    name: fill(base.name)!,
    intro: fill(base.intro)!,
    closing: fill(base.closing)!,
    steps: base.steps.map(s => ({ ...s, title: fill(s.title)!, prompt: fill(s.prompt)!, hint: fill(s.hint), body: fill(s.body), placeholder: fill(s.placeholder) })),
    onDone: () => prayedFor(person.id),
  };
}

export const WHOLENESS_GUIDE_IDS = ['wind-down', 'whatever-true', 'lament', 'money-moment', 'relational-examen'];
