// ============ Living whole: small practices ============
//
// Four short guided practices. Each begins with a truth about God and ends by asking what it
// showed of Him (the "reveals-god" step).
//
// 'pray-for-person' uses the token {name}: the app puts the person's name wherever it appears.
// 'serve' has a write step with id 'act': the app shows ideas for loving your neighbor beside it.
//
// DRAFT: hand-written, for review (docs/wholeness-review.md). Scripture is the Berean Standard
// Bible, word for word; the prayer in 'pray-for-person' is adapted, and says so.

import type { GuidedPractice } from '@/lib/today/guided';

export const SMALL_PRACTICES: GuidedPractice[] = [
  // ---- Body: Gratitude for the body ----
  {
    id: 'gratitude-body',
    name: 'Gratitude for the body',
    intro: 'God made your body, knit it together and knows it completely (Psalm 139:13–16). He cares for it now, and one day He will raise it. Thank Him for what it let you do today, and bring Him what is tired or hurting. About 5 minutes.',
    activity: 'practice',
    closing: '“It is sown in weakness; it is raised in power.” 1 Corinthians 15:43',
    steps: [
      {
        id: 'arrive',
        kind: 'pause',
        title: 'Arrive',
        prompt: 'Notice your body, just as it is today.',
        hint: 'Breathe slowly. There’s nothing to fix or judge here. God is with you in this body.',
        seconds: 30,
      },
      {
        id: 'made',
        kind: 'read',
        title: 'Made by Him',
        prompt: 'Read this slowly. He made you, and He knows you.',
        body: 'For You formed my inmost being; You knit me together in my mother’s womb. I praise You, for I am fearfully and wonderfully made. Marvelous are Your works, and I know this very well. My frame was not hidden from You when I was made in secret, when I was woven together in the depths of the earth. Your eyes saw my unformed body; all my days were written in Your book and ordained for me before one of them came to be.\n\nPsalm 139:13–16',
      },
      {
        id: 'thanks',
        kind: 'write',
        title: 'Thank Him',
        prompt: 'What did your body let you do today?',
        hint: 'Small things count: you woke, you breathed, you tasted something good, you heard a voice you love, you held someone’s hand. On a hard day, one thing is plenty.',
        placeholder: 'Thank You that today I…',
      },
      {
        id: 'bring',
        kind: 'write',
        title: 'Bring Him what hurts',
        prompt: 'Is there tiredness, pain or grief in your body today? Tell Him about it.',
        hint: 'On pain days, this may be the whole prayer, and that is enough. You can grieve what your body used to do. He is near to you in it.',
        verse: { text: 'He gives power to the faint and increases the strength of the weak.', reference: 'Isaiah 40:29' },
        placeholder: 'Lord, my body…',
      },
      {
        id: 'raised',
        kind: 'read',
        title: 'Your body will be raised',
        prompt: 'This is God’s promise for the body He made.',
        body: 'Your body is not a shell God will throw away. Jesus rose bodily from the grave, and those who belong to Him will be raised too. Whatever your body carries now, weakness, illness, age or loss, is not the end of its story.\n\nSo will it be with the resurrection of the dead: What is sown is perishable; it is raised imperishable. It is sown in dishonor; it is raised in glory. It is sown in weakness; it is raised in power. It is sown a natural body; it is raised a spiritual body.\n\n1 Corinthians 15:42–44',
      },
      {
        id: 'reveals-god',
        kind: 'reveals-god',
        title: 'Back to God',
        prompt: 'What did this show you about the God who made your body?',
        hint: 'However small. You can add it to your Portraits of God.',
        placeholder: 'God is…',
      },
    ],
  },

  // ---- Body / Mind: Digital Sabbath ----
  {
    id: 'digital-sabbath',
    name: 'Digital Sabbath',
    intro: 'God rested on the seventh day, and He made rest a gift for His people, not a reward for finishing everything (Exodus 20:8–11). Jesus still says, “Come with Me privately to a solitary place, and let us rest for a while” (Mark 6:31). Choose a stretch of time to set your phone down and be with Him and the people in front of you.',
    activity: 'practice',
    closing: 'When you pick your phone back up, pause first and thank Him for the time. “Be still and know that I am God.” Psalm 46:10',
    steps: [
      {
        id: 'why',
        kind: 'read',
        title: 'A gift, not a rule',
        prompt: 'Read this slowly.',
        body: 'Remember the Sabbath day by keeping it holy.\n\nExodus 20:8\n\nGod doesn’t need you to be always reachable. He holds the world while you step away. Setting the phone down is a small way of saying: You are God, and I am not.',
      },
      {
        id: 'window',
        kind: 'write',
        title: 'Choose your time',
        prompt: 'How long will you set your phone down? An hour, an evening, a morning, a day?',
        hint: 'Choose something you can really keep. Wholelicity can’t lock other apps or silence your phone for you, so put it somewhere out of reach: a drawer, another room, face down on a shelf.',
        verse: { text: 'Pay careful attention, then, to how you walk, not as unwise but as wise, redeeming the time, because the days are evil.', reference: 'Ephesians 5:15–16' },
        placeholder: 'I’ll set it down for…',
      },
      {
        id: 'intention',
        kind: 'write',
        title: 'What it’s for',
        prompt: 'This time is for God and the people in front of you. Who or what will you give it to?',
        hint: 'A walk, a meal, prayer, reading Scripture, playing with your kids, a long conversation, a nap.',
        placeholder: 'This time is for…',
      },
      {
        id: 'begin',
        kind: 'read',
        title: 'Pray to begin',
        prompt: 'Pray this as your own, then put the phone away.',
        body: 'Lord, You are always present, and You never need a screen to reach me. I set this down for a while and turn to You. Quiet the pull to check and scroll. Let me notice You, and love the people You put in front of me. This time is Yours. Amen.',
      },
      {
        id: 'still',
        kind: 'pause',
        title: 'Be still',
        prompt: 'Rest for a moment before you begin.',
        hint: 'Breathe slowly. Nothing on that screen is more important than the God who is here.',
        verse: { text: 'Be still and know that I am God; I will be exalted among the nations, I will be exalted over the earth.', reference: 'Psalm 46:10' },
        seconds: 30,
      },
      {
        id: 'reveals-god',
        kind: 'reveals-god',
        title: 'Back to God',
        prompt: 'What does it show you about God that He gave His people rest as a gift?',
        hint: 'However small. You can add it to your Portraits of God.',
        placeholder: 'God is…',
      },
    ],
  },

  // ---- Relationships: Loving your neighbor ----
  {
    id: 'serve',
    name: 'Loving your neighbor',
    intro: '“We love because He first loved us” (1 John 4:19). God came near to us in Jesus, and He sends us to come near to others. Choose one person this week, and one concrete way to love them.',
    activity: 'practice',
    closing: '“Little children, let us love not in word and speech, but in action and truth.” 1 John 3:18',
    steps: [
      {
        id: 'look-back',
        kind: 'write',
        title: 'Looking back',
        prompt: 'Last time, what happened? Where did you see God?',
        hint: 'Optional. Skip this if it’s your first time, or if nothing comes to mind.',
        placeholder: 'Last time…',
      },
      {
        id: 'story',
        kind: 'read',
        title: 'Who is my neighbor?',
        prompt: 'Read Jesus’ answer, from Luke 10:25–37.',
        body: 'An expert in the law asked Jesus what he must do to inherit eternal life. He knew the answer already: love God with everything, and “Love your neighbor as yourself.” Then he asked, “And who is my neighbor?”\n\nJesus told a story. A man was beaten and left by the road. Two religious men saw him and passed by on the other side. A Samaritan, someone the listeners would have looked down on, stopped, bandaged his wounds, took him to an inn and paid for his care.\n\nJesus asked which one was a neighbor to the man. “The one who showed him mercy,” the expert replied. Then Jesus told him, “Go and do likewise.”',
      },
      {
        id: 'who',
        kind: 'write',
        title: 'Who is near you',
        prompt: 'Who has God put near you this week?',
        hint: 'Someone at home, at work, on your street, at church, or someone hard to love. Choose one person.',
        placeholder: 'This week, I’ll love…',
      },
      {
        id: 'act',
        kind: 'write',
        title: 'One act of love',
        prompt: 'What is one concrete thing you could do for them this week?',
        hint: 'Ideas are below. Small and specific is best.',
        placeholder: 'I will…',
      },
      {
        id: 'ask',
        kind: 'pause',
        title: 'Ask for His love',
        prompt: 'Ask God to love them through you.',
        hint: 'You don’t have to manufacture this love. He loved you first, and He loves them too.',
        verse: { text: 'We love because He first loved us.', reference: '1 John 4:19' },
        seconds: 20,
      },
      {
        id: 'reveals-god',
        kind: 'reveals-god',
        title: 'Back to God',
        prompt: 'What does this show you about how God loves you?',
        hint: 'However small. You can add it to your Portraits of God.',
        placeholder: 'God is…',
      },
    ],
  },

  // ---- Relationships: Pray for them now ----
  {
    id: 'pray-for-person',
    name: 'Pray for them now',
    intro: 'God loves this person more than you do, and He invites you to bring them to Him. Take two minutes to pray for them, using one of Paul’s prayers as a guide.',
    activity: 'practice',
    closing: '“I thank my God every time I remember you.” Philippians 1:3',
    steps: [
      {
        id: 'bring-to-mind',
        kind: 'pause',
        title: 'Bring them to mind',
        prompt: 'Picture {name}, and bring them before God.',
        hint: 'He already knows everything about them: what they carry, what they need, what they hope for.',
        seconds: 20,
      },
      {
        id: 'pauls-prayer',
        kind: 'read',
        title: 'Paul’s prayer for them',
        prompt: 'Pray this slowly for {name}. It is adapted from Ephesians 1:17–19.',
        body: 'Glorious Father, God of our Lord Jesus Christ, I ask You to give {name} a spirit of wisdom and revelation in knowing You. I ask that the eyes of {name}’s heart may be enlightened, so that {name} may know the hope of Your calling, the riches of Your glorious inheritance in the saints, and the surpassing greatness of Your power to us who believe. Amen.\n\nAdapted from Ephesians 1:17–19',
      },
      {
        id: 'ask',
        kind: 'write',
        title: 'Your prayer',
        prompt: 'What do you want to ask God for, for {name}?',
        hint: 'Anything at all: something they’re facing, something you hope for them, or simply that they would know God more.',
        placeholder: 'Lord, I ask…',
      },
      {
        id: 'reveals-god',
        kind: 'reveals-god',
        title: 'Back to God',
        prompt: 'What did praying for {name} show you about God?',
        hint: 'However small. You can add it to your Portraits of God.',
        placeholder: 'God is…',
      },
    ],
  },
];
