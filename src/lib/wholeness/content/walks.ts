// ============ Living whole: prayer walks ============
//
// Four walks to pray as you go. Each has an anchor verse, nine short prompts spoken to the walker
// and spread across the walk, and a closing line. The walk is for meeting God, not for exercise:
// no steps, distance or pace.
//
// DRAFT: hand-written, for review (docs/wholeness-review.md). Scripture is the Berean Standard
// Bible, word for word.

import type { WalkScript } from '../types';

export const WALKS: WalkScript[] = [
  {
    id: 'creation-walk',
    name: 'Creation walk',
    description: 'Notice what God has made, and let it tell you about Him.',
    anchor: { text: 'The heavens declare the glory of God; the skies proclaim the work of His hands.', reference: 'Psalm 19:1' },
    prompts: [
      'As you set out, tell God you’d like to notice Him on this walk. He has been speaking through what He made long before you arrived.',
      'Look up. The same God who set the sky in place knows your name. Let the sky remind you how big He is.',
      'Find one living thing: a tree, a weed in a crack, a bird. God made it on purpose and keeps it alive today. Thank Him for it.',
      'Paul says God’s eternal power and divine nature can be seen in what He has made (Romans 1:20). What does what you can see tell you about Him?',
      'Listen for a moment. Wind, birds, water, even traffic. God is present in all of it. Let the sounds turn into praise.',
      'Notice something small and detailed: a leaf’s veins, the pattern of bark, a stone. The God of galaxies also cares about the small things, and about you.',
      'Feel the air on your face or the ground under your feet. You are part of His creation too, made with the same care.',
      'Is there something here that is broken or struggling? Creation is waiting to be made new, and so are we. Ask Him to make all things new.',
      'Before you head home, name one thing you saw of God on this walk. Tell Him what it showed you.',
    ],
    closing: 'Everything you saw today was made by Him, and so were you. Carry that home with you.',
  },
  {
    id: 'neighborhood-walk',
    name: 'Neighborhood walk',
    description: 'Pray for the homes, schools and workplaces you pass.',
    anchor: { text: 'Seek the prosperity of the city to which I have sent you as exiles. Pray to the LORD on its behalf, for if it prospers, you too will prosper.', reference: 'Jeremiah 29:7' },
    prompts: [
      'As you set out, remember that God has placed you here on purpose. Ask Him to show you your neighborhood the way He sees it.',
      'Look at the homes you pass. Behind every door are people God knows by name. Pray for peace in those homes today.',
      'If you pass a school or see children, pray for them: that they would be safe, known and loved, and that they would come to know God.',
      'Pass a shop, office or workplace? Pray for the people working there: for fair treatment, for rest, and for God’s kindness in their day.',
      'Think of one neighbor you actually know. Pray for them by name. Ask God what they might need this week.',
      'Is there a place here where people are lonely, sick or struggling? A care home, a hospital, a quiet house. Ask God to comfort them and to send someone.',
      'Pass a church? Pray for it to love this neighborhood well, and for the people who lead it.',
      'If you see anyone on your walk, pray a silent blessing over them as you pass. God loves them more than you can know.',
      'As you turn for home, ask God how you could be part of His answer to these prayers. Listen for one small idea.',
    ],
    closing: 'God loves this place more than you do. You walked it with Him today, and He heard every prayer.',
  },
  {
    id: 'burden-walk',
    name: 'Walking with a burden',
    description: 'Bring one heavy thing to God, a step at a time.',
    anchor: { text: 'Cast all your anxiety on Him, because He cares for you.', reference: '1 Peter 5:7' },
    prompts: [
      'As you begin, name the one thing that feels heaviest today. You don’t have to explain it well. God already knows.',
      'Walk slowly for a moment. God is with you on this path, the way He has been with you through everything so far.',
      'Tell Him honestly how this burden feels: tiring, frightening, unfair, confusing. He can hold all of it.',
      'Remember who you are talking to. He is strong enough to carry this, and He cares about you, not only about the problem.',
      'Is there a part of this you have been trying to control? Open your hands as you walk, and offer that part to Him.',
      'Ask Him for one thing you need today: wisdom, courage, rest, help from someone. Ask plainly. He invites you to.',
      'Think of a time God was faithful to you before. Thank Him for it. The One who carried you then is carrying you now.',
      'Breathe slowly and pray as you walk: “You care for me.” Let each breath be a small handing over.',
      'As you head home, you may still be carrying this. That’s okay. You are not carrying it alone, and you can hand it to Him again tomorrow.',
    ],
    closing: 'He cares for you. Whatever is still unsolved, you walk home with Him beside you.',
  },
  {
    id: 'gratitude-walk',
    name: 'Gratitude walk',
    description: 'Thank God for His gifts as you notice them along the way.',
    anchor: { text: 'This is the day that the LORD has made; we will rejoice and be glad in it.', reference: 'Psalm 118:24' },
    prompts: [
      'As you set out, thank God for this day. It is a gift from Him, whatever kind of day it has been.',
      'Thank Him for something you can see right now. Let your eyes find it, and say thank You out loud or in your heart.',
      'Thank Him for something you can hear: a voice, birdsong, the wind, your own breath.',
      'Think of one person you love. Thank God for them, and for one specific thing about them.',
      'Thank Him for something ordinary you usually don’t notice: clean water, a roof, a meal today, a bed tonight.',
      'Remember a prayer He has answered, big or small. Thank Him for listening.',
      'Thank Him for something hard that taught you about His faithfulness, if you can. If not today, that’s okay too.',
      'Thank Him for who He is, not only for what He gives: patient, kind, faithful, near.',
      'As you head home, choose one gift from this walk to carry with you. Thank Him for it once more.',
    ],
    closing: 'Every good gift you noticed today came from His hand. Give thanks to the LORD, for He is good.',
  },
];
