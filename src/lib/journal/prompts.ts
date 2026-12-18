// ============ A daily journal prompt ============
//
// One a day, the same all day (it changes at midnight). Every prompt turns toward God
// first; on days with a reading, some are about that passage.

const GENERAL = [
  'Where did you notice God’s kindness today, even in something small?',
  'What is one thing you know to be true about God that you need to remember right now?',
  'What are you carrying that you could hand over to God today?',
  'Where have you seen God’s faithfulness in the last year? Write down one story.',
  'What would change today if you really believed God is near?',
  'What are you thankful for this morning? Name three gifts from God.',
  'Is there a prayer God has answered that you haven’t thanked Him for yet?',
  'What worry keeps coming back? What does Scripture say about God in that place?',
  'Who has God put in your life to love this week? How might you show it?',
  'Which name of God means the most to you right now, and why?',
  'Where do you need God’s wisdom today? Ask Him plainly.',
  'What does it mean to you today that God is your Father?',
  'What has God been teaching you lately, slowly, over time?',
  'Where are you waiting on God? What do you know of Him while you wait?',
  'What is one way you saw grace today, given or received?',
  'If you could ask God one question today, what would it be?',
  'What part of your life do you most need God’s peace in right now?',
  'Remember a time God made a way when you couldn’t see one. What did it show you about Him?',
  'What sin or weight do you want to confess and let go of today?',
  'How has God been patient with you? Thank Him for one specific way.',
  'What is something beautiful you saw today that points to the Creator?',
  'Where are you being invited to trust God more fully?',
  'What does Jesus’ life show you about who God is?',
  'Write a short prayer of praise using only what you know of God’s character.',
  'Who do you need to forgive, remembering how God has forgiven you?',
  'What is God asking you to rest from?',
  'What promise of God are you holding onto this season?',
  'How have you seen the Holy Spirit at work in you or around you recently?',
];

const READING = [
  'What does {place} show you about who God is?',
  'In {place}, what does God do, say or promise? What does that tell you about Him?',
  'What word or phrase from {place} stayed with you? Why do you think it did?',
  'How does {place} invite you to respond to God today?',
];

const dayNumber = (d: Date) => Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86_400_000);

/** Prompts about the intention they've set, in their own words */
const INTENTION = [
  'Your intention this season: “{intention}”. Where did you see God meet you in that today?',
  'You named “{intention}” as what God is inviting you into. What is one small step toward it today?',
  'Thinking of “{intention}”: what does it show you about who God is that He would invite you there?',
];

/** Today's prompt; `offset` gives another one (for "Another prompt"); `intention` is the one they've set */
export function dailyPrompt(place?: string, offset = 0, now = new Date(), intention?: string): string {
  const n = dayNumber(now) + offset;
  // About every third day, a prompt about their intention (when they've set one)
  if (intention && ((n % 3) + 3) % 3 === 1) return INTENTION[((Math.floor(n / 3) % INTENTION.length) + INTENTION.length) % INTENTION.length].replace('{intention}', intention.replace(/[.!]+$/, ''));
  // About every third day, a prompt about today's reading (when there is one)
  if (place && ((n % 3) + 3) % 3 === 0) return READING[((Math.floor(n / 3) % READING.length) + READING.length) % READING.length].replace('{place}', place);
  return GENERAL[((n % GENERAL.length) + GENERAL.length) % GENERAL.length];
}
