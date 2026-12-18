// ============ Living whole: the areas of life ============
//
// Know God. Know yourself. Live whole. Their walk with God is the root, at the centre; the five
// other areas are what grows from it (Mark 12:30–31, with Matthew 6:21 for money). Every practice
// belongs to one of these. Verses are Berean Standard Bible.

export type AreaId = 'god' | 'mind' | 'heart' | 'body' | 'money' | 'relationships';

/** The five areas that grow from the root */
export const LIVE_WHOLE: AreaId[] = ['mind', 'heart', 'body', 'money', 'relationships'];
export const ALL_AREAS: AreaId[] = ['god', ...LIVE_WHOLE];

export interface AreaInfo {
  /** As a heading ("Body") */
  name: string;
  /** What it covers, in a few words */
  example: string;
  /** As an answer to "Which part of your life would you most like God's help with?" */
  choice: string;
  /** Its colour in the wholeness flower */
  colour: string;
  /** The truth about God it grows from */
  verse: { text: string; ref: string };
  /** A short prayer for the week, when it's their focus */
  prayer: string;
}

export const AREAS: Record<AreaId, AreaInfo> = {
  god: {
    name: 'Your walk with God',
    example: 'Scripture, prayer, knowing Him',
    choice: 'Mostly my walk with God',
    colour: '#F2D99A',
    verse: { text: 'O God, You are my God. Earnestly I seek You; my soul thirsts for You.', ref: 'Psalm 63:1' },
    prayer: 'Father, I want to know You more this week. Meet me in Your word, draw me to pray, and let me find You near.',
  },
  mind: {
    name: 'Mind',
    example: 'Your thoughts, and what fills your mind',
    choice: 'My mind and thoughts',
    colour: '#9DB8F2',
    verse: { text: 'Be transformed by the renewing of your mind.', ref: 'Romans 12:2' },
    prayer: 'Lord, renew my mind this week. When my thoughts run ahead or turn against me, bring me back to what is true about You.',
  },
  heart: {
    name: 'Heart',
    example: 'Your emotions, and what you’re carrying',
    choice: 'My heart and emotions',
    colour: '#F2A7B8',
    verse: { text: 'Trust in Him at all times, O people; pour out your hearts before Him. God is our refuge.', ref: 'Psalm 62:8' },
    prayer: 'God, You are my refuge. This week I bring You what I feel, all of it, and trust You to hold me in it.',
  },
  body: {
    name: 'Body',
    example: 'Sleep, rest, energy, and how you care for it',
    choice: 'My body and health',
    colour: '#9FD8B4',
    verse: { text: 'You are not your own; you were bought at a price. Therefore glorify God with your body.', ref: '1 Corinthians 6:19–20' },
    prayer: 'Creator God, You made this body and You care for it. Help me rest, receive and honour You in how I live in it this week.',
  },
  money: {
    name: 'Money',
    example: 'Provision, worry, and generosity',
    choice: 'My money',
    colour: '#E8C27A',
    verse: { text: 'The earth is the LORD’s, and the fullness thereof.', ref: 'Psalm 24:1' },
    prayer: 'Father, everything I have is Yours. Free me from worry, make me content and generous, and let me trust You as my provider this week.',
  },
  relationships: {
    name: 'Relationships',
    example: 'Family, friends, church and neighbours',
    choice: 'My relationships',
    colour: '#C3A6F0',
    verse: { text: 'As I have loved you, so you also must love one another.', ref: 'John 13:34' },
    prayer: 'Jesus, You loved me first. Help me love the people You’ve given me this week: patiently, honestly and well.',
  },
};

export type AreaState = 'flourishing' | 'okay' | 'care';

export const STATES: { id: AreaState; name: string }[] = [
  { id: 'flourishing', name: 'Flourishing' },
  { id: 'okay', name: 'Okay' },
  { id: 'care', name: 'Needs care' },
];

export const stateName = (s: AreaState) => STATES.find(x => x.id === s)?.name ?? s;
