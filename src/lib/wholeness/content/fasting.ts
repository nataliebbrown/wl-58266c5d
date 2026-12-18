// ============ Living whole: Fasting (God) ============
//
// DRAFT until reviewed. Hand-written, stored. Scripture: Berean Standard Bible, word for word.
// Safety: food fasts are never longer than one day, each begins with a health screen, and any
// "yes" offers a non-food fast instead ('fast-thing'). Breaking a fast early is always fine.

import type { Journey, SafetyScreen } from '../types';

const FOOD_FAST_SAFETY: SafetyScreen = {
  title: 'Before you fast from food',
  intro:
    'God cares for your body. He made it, and He calls it good. Before you set food aside, please answer these honestly. There is no wrong answer.',
  questions: [
    'Are you pregnant or nursing?',
    'Do you have diabetes or another health condition?',
    'Do you take medication that needs to be taken with food?',
    'Do you have an eating disorder now, or have you had one in the past?',
    'Are you under 18?',
  ],
  redirect: {
    message:
      'Thank you for answering honestly. Going without food isn’t the right way for you to fast right now, and that is completely okay. God looks at the heart, not the plate. Setting aside something other than food, like your phone, a habit or a comfort, honors Him just as truly, and He meets people there just as fully. If you would like to fast from food in the future, a doctor can help you know whether it is safe.',
    alternative: 'fast-thing',
  },
};

const BREAK_ANYTIME =
  'You can stop and break the fast at any time, without guilt. If you feel unwell, faint or dizzy, eat something. God is not measuring how long you lasted. He is glad you turned toward Him.';

export const FASTING: Journey[] = [
  // ---------- A meal given to God ----------
  {
    id: 'fast-meal',
    area: 'god',
    name: 'A meal given to God',
    description: 'Skip one meal and spend that time with God.',
    intro:
      'Fasting is simply setting something aside to seek God. For this fast, you skip one meal and give that time to Him instead. Drink water as usual. ' +
      BREAK_ANYTIME,
    minutesPerDay: 15,
    safety: FOOD_FAST_SAFETY,
    closing:
      'You gave God a meal, and He gave you Himself. Eat your next meal slowly, with thanks. “Taste and see that the LORD is good; blessed is the man who takes refuge in Him!” (Psalm 34:8)',
    parts: [
      {
        id: 'fast-meal',
        name: 'One meal',
        intro: 'Choose the meal you will give to God. When that time comes, open this and begin.',
        days: [
          {
            title: 'A meal given to God',
            teaching:
              'God is the one who truly feeds us. When Jesus was hungry in the wilderness, He answered, “Man shall not live on bread alone, but on every word that comes from the mouth of God.”\n\nFasting is not a way to impress God or earn anything from Him. Jesus told His followers to fast quietly, for their Father who sees in secret. It is a way of saying with your body: I want You more than this.\n\nFor the time you would usually spend eating, you will pray. If your stomach rumbles, let it remind you of your hunger for God.',
            passage: {
              text: 'But when you fast, anoint your head and wash your face, so that your fasting will not be obvious to men, but only to your Father, who is unseen. And your Father, who sees what is done in secret, will reward you.',
              reference: 'Matthew 6:17–18',
            },
            steps: [
              {
                id: 'still',
                kind: 'pause',
                seconds: 45,
                title: 'Be still',
                prompt: 'At the time you would usually eat, sit quietly. God is here.',
                verse: {
                  text: '“Yet even now,” declares the LORD, “return to Me with all your heart, with fasting, weeping, and mourning.”',
                  reference: 'Joel 2:12',
                },
              },
              {
                id: 'seeking',
                kind: 'write',
                title: 'What you are seeking',
                prompt: 'What are you seeking God for? Tell Him: a need, a person, a decision, or simply more of Him.',
                hint: 'You can also just sit with Him. That is enough.',
                placeholder: 'Lord, I am seeking You for…',
              },
              {
                id: 'bread',
                kind: 'read',
                title: 'Not on bread alone',
                prompt: 'Pray this slowly.',
                body: '“Man shall not live on bread alone, but on every word that comes from the mouth of God.” (Matthew 4:4)\n\nFather, You are my bread. You feed me, body and soul. I am hungry, and I bring my hunger to You. Thank You that You hear me in secret. Amen.',
              },
            ],
            action: 'When you next eat, give thanks before the first bite, and eat slowly.',
          },
        ],
      },
    ],
  },

  // ---------- A day of fasting ----------
  {
    id: 'fast-day',
    area: 'god',
    name: 'A day of fasting',
    description: 'From sunrise to sunset, set food aside and seek God.',
    intro:
      'For one day, from sunrise to sunset, you will go without food and give your hunger to God. Keep drinking water through the day. Eat a normal meal the evening before, and plan something gentle to break the fast at sunset. ' +
      BREAK_ANYTIME,
    minutesPerDay: 20,
    safety: FOOD_FAST_SAFETY,
    closing:
      'You spent a day seeking God, and He was with you in every hour of it. Whatever you felt, He saw. Now go and share your bread: “Isn’t it to share your bread with the hungry…?” (Isaiah 58:7)',
    parts: [
      {
        id: 'fast-day',
        name: 'Sunrise to sunset',
        intro: 'Open this in the morning, come back at your usual meal times, and return at sunset to break the fast.',
        days: [
          {
            title: 'A day of fasting',
            teaching:
              'God invites His people to return to Him with all their heart. Through Joel He says, “Return to Me with all your heart, with fasting.” And He tells us why we can: He is gracious and compassionate, slow to anger, abounding in loving devotion.\n\nFasting does not twist God’s arm. It opens our hands. It clears space, makes us aware of our dependence, and turns our hunger into prayer.\n\nGod also cares what our fasting does for others. Through Isaiah He says the fast He chooses is to set the oppressed free and share bread with the hungry. So today, what you save by not eating can go to someone in need.',
            passage: {
              text: 'Isn’t this the fast that I have chosen: to break the chains of wickedness, to untie the cords of the yoke, to set the oppressed free and tear off every yoke? Isn’t it to share your bread with the hungry, to bring the poor and homeless into your home, to clothe the naked when you see him, and not to turn away from your own flesh and blood?',
              reference: 'Isaiah 58:6–7',
            },
            steps: [
              {
                id: 'morning',
                kind: 'write',
                title: 'Morning: give Him the day',
                prompt: 'What are you seeking God for today? Write it down so you can return to it.',
                hint: 'A need, a person, a decision, repentance, or simply more of Him.',
                placeholder: 'Today I am seeking You for…',
                verse: {
                  text: 'So rend your hearts and not your garments, and return to the LORD your God. For He is gracious and compassionate, slow to anger, abounding in loving devotion.',
                  reference: 'Joel 2:13',
                },
              },
              {
                id: 'meal-times',
                kind: 'read',
                title: 'At the usual meal times',
                prompt: 'Come back to this at each time you would usually eat. Read it slowly and pray.',
                body: 'Feeling hungry? “Man shall not live on bread alone, but on every word that comes from the mouth of God.” (Matthew 4:4)\n\nJesus said, “I am the bread of life. Whoever comes to Me will never hunger, and whoever believes in Me will never thirst.” (John 6:35)\n\nLord, I am hungry, and I turn my hunger toward You. You are what I need most. Hear me as I pray again for what I brought You this morning. Amen.\n\nIf you feel unwell, eat something. That is not failure. God is kind.',
              },
              {
                id: 'breaking',
                kind: 'write',
                title: 'Sunset: breaking the fast',
                prompt: 'Before you eat, thank God for today. What did you notice about Him, or about yourself?',
                hint: 'Break the fast gently, with something light, and give thanks for the food.',
                placeholder: 'Today I noticed…',
                verse: {
                  text: 'So whether you eat or drink or whatever you do, do it all to the glory of God.',
                  reference: '1 Corinthians 10:31',
                },
              },
            ],
            action: 'Give what you saved by not eating today to someone in need: a meal, a gift, or a share of your bread.',
          },
        ],
      },
    ],
  },

  // ---------- Setting something aside ----------
  {
    id: 'fast-thing',
    area: 'god',
    name: 'Setting something aside',
    description: 'Seven days of setting aside something that is not food, to make room for God.',
    intro:
      'For seven days you will set aside one thing that is not food: social media, a show, a habit, a comfort you reach for without thinking. Each time you would have reached for it, you will turn to God instead. Choose something that is not needed for your health: not food, sleep or medication. If you slip, simply begin again. God is not keeping score.',
    minutesPerDay: 7,
    closing:
      'For seven days you made room, and God filled it with Himself. You may choose to keep some of that space. Whatever you decide, keep turning to Him. “You have made known to me the path of life; You will fill me with joy in Your presence, with eternal pleasures at Your right hand.” (Psalm 16:11)',
    parts: [
      {
        id: 'fast-thing',
        name: 'Seven days',
        intro: 'Day 1 is about choosing what to set aside and why. The other days help you pray at the moments you would have reached for it.',
        days: [
          {
            title: 'Choosing what and why',
            teaching:
              'God calls His people to return to Him with all their heart. Fasting is one way we do that: we set something aside so that we can seek Him more fully.\n\nIt does not have to be food. Anything that fills the space where God could be can be set aside: a screen, a habit, a small comfort we reach for when we are bored, lonely or anxious. What matters is not the thing itself but the turning: away from it, toward Him.\n\nToday, choose what to set aside, and ask yourself what you are seeking God for.',
            passage: {
              text: '“Yet even now,” declares the LORD, “return to Me with all your heart, with fasting, weeping, and mourning.” So rend your hearts and not your garments, and return to the LORD your God. For He is gracious and compassionate, slow to anger, abounding in loving devotion. And He relents from sending disaster.',
              reference: 'Joel 2:12–13',
            },
            steps: [
              {
                id: 'what',
                kind: 'write',
                title: 'What you will set aside',
                prompt: 'What will you set aside for the next seven days?',
                hint: 'Choose something you would notice missing. Not food, sleep or medication.',
                placeholder: 'For seven days I will set aside…',
              },
              {
                id: 'why',
                kind: 'write',
                title: 'What you are seeking',
                prompt: 'What are you seeking God for?',
                hint: 'A need, a person, a decision, healing, direction, or simply more of Him.',
                placeholder: 'I am seeking You for…',
              },
              {
                id: 'moments',
                kind: 'write',
                title: 'Your moments',
                prompt: 'When do you usually reach for it? Those moments will become your prayer times.',
                placeholder: 'I usually reach for it when…',
              },
            ],
            action: 'Make it a little harder to reach for: move it, log out, or put it out of sight.',
          },
          {
            title: 'In secret',
            teaching:
              'Jesus told His followers not to make a show of fasting. Wash your face, He said, and let it be between you and your Father, who sees in secret.\n\nYour Father sees. He sees the small moment when you put the phone down, or turn from the habit, and whisper a prayer instead. No one else may notice. He does.\n\nToday, each time you would have reached for what you set aside, turn to Him quietly.',
            passage: {
              text: 'But when you fast, anoint your head and wash your face, so that your fasting will not be obvious to men, but only to your Father, who is unseen. And your Father, who sees what is done in secret, will reward you.',
              reference: 'Matthew 6:17–18',
            },
            steps: [
              {
                id: 'seen',
                kind: 'pause',
                seconds: 40,
                title: 'He sees you',
                prompt: 'Be still. Your Father sees you, here, now.',
              },
              {
                id: 'prayer',
                kind: 'read',
                title: 'A prayer for the moments',
                prompt: 'Pray this each time you would have reached for it today.',
                body: 'Father, I turn to You instead. You see me. Fill this space with Yourself. Amen.',
              },
            ],
            action: 'Pray at every moment you would have reached for it today, even if it is just one word: “Father.”',
          },
          {
            title: 'My soul thirsts for You',
            teaching:
              'David wrote this psalm in the wilderness, a dry and weary land. He did not only want water. He wanted God.\n\nWhen we set something aside, we often discover how much we were reaching for it to fill a thirst. That restlessness is not a failure. It is an invitation. Underneath it is a longing that only God can meet.\n\nToday, let the restlessness turn into prayer.',
            passage: {
              text: 'O God, You are my God. Earnestly I seek You; my soul thirsts for You. My body yearns for You in a dry and weary land without water.',
              reference: 'Psalm 63:1',
            },
            steps: [
              {
                id: 'thirst',
                kind: 'write',
                title: 'The thirst underneath',
                prompt: 'When you wanted to reach for it, what were you really looking for? Rest, distraction, comfort, company?',
                placeholder: 'I think I was looking for…',
              },
              {
                id: 'seek',
                kind: 'read',
                title: 'Seek Him',
                prompt: 'Pray David’s words as your own.',
                body: 'O God, You are my God. Earnestly I seek You. My soul thirsts for You. Meet me in the dry places today. Amen.',
              },
            ],
          },
          {
            title: 'The bread of life',
            teaching:
              'Jesus does not only give us what we need. He is what we need. “I am the bread of life,” He said. Whoever comes to Him will never hunger.\n\nHalfway through a fast, the thing we set aside can start to feel very big. Jesus offers Himself in its place, and He is more satisfying than anything we gave up.\n\nToday, come to Him at each moment of wanting.',
            passage: {
              text: 'Jesus answered, “I am the bread of life. Whoever comes to Me will never hunger, and whoever believes in Me will never thirst.',
              reference: 'John 6:35',
            },
            steps: [
              {
                id: 'come',
                kind: 'pause',
                seconds: 45,
                title: 'Come to Him',
                prompt: 'Sit quietly and come to Jesus. Let Him be enough for this minute.',
              },
              {
                id: 'noticing',
                kind: 'write',
                title: 'What you are noticing',
                prompt: 'Halfway through, what are you noticing? About yourself, and about Him?',
                placeholder: 'I am noticing…',
              },
            ],
            action: 'At one of your moments today, read a psalm instead of reaching for what you set aside.',
          },
          {
            title: 'Every word from His mouth',
            teaching:
              'When Jesus was tempted in the wilderness after forty days of fasting, He answered with Scripture: man does not live on bread alone, but on every word that comes from the mouth of God.\n\nGod’s word sustains us. The space you have made this week is space for Him to speak. You do not have to fill it with noise.\n\nToday, let one of your moments become a moment of listening.',
            passage: {
              text: 'But Jesus answered, “It is written: ‘Man shall not live on bread alone, but on every word that comes from the mouth of God.’”',
              reference: 'Matthew 4:4',
            },
            steps: [
              {
                id: 'listen',
                kind: 'pause',
                seconds: 60,
                title: 'Listen',
                prompt: 'Be still for a minute. Ask God, “What would You like to say to me?” Then listen.',
              },
              {
                id: 'heard',
                kind: 'write',
                title: 'What you heard',
                prompt: 'Did anything come to mind? A verse, a person, a word of comfort or challenge?',
                hint: 'If nothing came, that is fine. You were with Him.',
                placeholder: 'I sensed…',
              },
            ],
          },
          {
            title: 'The fast God chooses',
            teaching:
              'God cares about the poor, the oppressed and the hungry, and He wants our fasting to turn us toward them too. Through Isaiah He says the fast He chooses is to share bread with the hungry and not turn away from those in need.\n\nThe time or attention you have saved this week can be given to someone else. Fasting that only turns inward misses part of God’s heart.\n\nToday, use what you have freed up to love someone.',
            passage: {
              text: 'Isn’t this the fast that I have chosen: to break the chains of wickedness, to untie the cords of the yoke, to set the oppressed free and tear off every yoke? Isn’t it to share your bread with the hungry, to bring the poor and homeless into your home, to clothe the naked when you see him, and not to turn away from your own flesh and blood?',
              reference: 'Isaiah 58:6–7',
            },
            steps: [
              {
                id: 'freed',
                kind: 'write',
                title: 'What you have freed up',
                prompt: 'What has setting this aside freed up: time, attention, money, energy?',
                placeholder: 'I have more…',
              },
              {
                id: 'who',
                kind: 'write',
                title: 'Someone in need',
                prompt: 'Who could you give some of it to?',
                placeholder: 'I could give it to…',
              },
            ],
            action: 'Give some of what you have freed up to someone in need today.',
          },
          {
            title: 'Return to Him',
            teaching:
              'God is gracious and compassionate, slow to anger and abounding in loving devotion. That is how this week began, and it is how it ends. Whether you kept your fast every day or slipped many times, He welcomed every turning toward Him.\n\nToday, look back on what God has shown you, and think about what comes next. You may want to take the thing back as it was, keep it smaller, or let it go.\n\nWhatever you choose, keep returning to Him. He is always glad to see you.',
            passage: {
              text: 'One thing I have asked of the LORD; this is what I desire: to dwell in the house of the LORD all the days of my life, to gaze on the beauty of the LORD and seek Him in His temple.',
              reference: 'Psalm 27:4',
            },
            steps: [
              {
                id: 'shown',
                kind: 'write',
                title: 'Looking back',
                prompt: 'Look back at what you were seeking God for on Day 1. What has He shown you this week?',
                placeholder: 'This week You showed me…',
              },
              {
                id: 'next',
                kind: 'write',
                title: 'What comes next',
                prompt: 'How will you relate to what you set aside from now on?',
                placeholder: 'From now on I want to…',
              },
              {
                id: 'thanks',
                kind: 'read',
                title: 'Give thanks',
                prompt: 'Pray this slowly.',
                body: 'Father, thank You for meeting me this week. Thank You for every time You welcomed me back. Keep me seeking You, the one thing I need. Amen.',
              },
            ],
          },
        ],
      },
    ],
  },
];
