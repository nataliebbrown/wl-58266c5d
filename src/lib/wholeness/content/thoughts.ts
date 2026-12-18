// ============ Living whole: a thought, and God's truth beside it ============
//
// Common anxious, shaming or spiraling thoughts, each with a plain truth that starts from who God
// is, and a verse to hold. Gentle, not glib: the truth never dismisses a real problem. Thoughts
// about self-harm or suicide are deliberately not here; the app routes those to crisis support.
//
// DRAFT: hand-written, for review (docs/wholeness-review.md). Scripture is the Berean Standard
// Bible, word for word.

import type { ThoughtTruth } from '../types';

export const THOUGHTS: ThoughtTruth[] = [
  // ---- Worth ----
  {
    id: 'not-enough',
    thought: 'I’m not enough.',
    category: 'worth',
    truth: 'God never asked you to be enough on your own. His grace is enough for you, and His strength shows up most clearly right where you feel the gap.',
    verse: { text: 'My grace is sufficient for you, for My power is perfected in weakness.', reference: '2 Corinthians 12:9' },
  },
  {
    id: 'worth-what-i-do',
    thought: 'I’m only worth what I get done.',
    category: 'worth',
    truth: 'God loved you before you did a single useful thing. Your worth is His gift to you, not a wage you earn by being productive.',
    verse: { text: 'For it is by grace you have been saved through faith, and this not from yourselves; it is the gift of God, not by works, so that no one can boast.', reference: 'Ephesians 2:8–9' },
  },
  {
    id: 'invisible',
    thought: 'Nobody really sees me.',
    category: 'worth',
    truth: 'God sees you, all of you, right now. Hagar was alone in the desert when she found Him and called Him the God who sees.',
    verse: { text: 'You are the God who sees me.', reference: 'Genesis 16:13' },
  },
  {
    id: 'behind-everyone',
    thought: 'Everyone else is ahead of me.',
    category: 'worth',
    truth: 'God is not ranking you against anyone. He holds your life and its timing in His hands, and He is not in a hurry with you.',
    verse: { text: 'My times are in Your hands; deliver me from my enemies and from those who pursue me.', reference: 'Psalm 31:15' },
  },

  // ---- Fear ----
  {
    id: 'something-terrible',
    thought: 'Something terrible is going to happen.',
    category: 'fear',
    truth: 'You can’t see tomorrow, but God is already there. Whatever comes, He will be your refuge in it, not watching from far away.',
    verse: { text: 'God is our refuge and strength, an ever-present help in times of trouble.', reference: 'Psalm 46:1' },
  },
  {
    id: 'cant-handle-this',
    thought: 'I can’t handle this.',
    category: 'fear',
    truth: 'Maybe not on your own, and God doesn’t ask you to. He promises to be with you in it, to strengthen you and hold you up.',
    verse: { text: 'Do not fear, for I am with you; do not be afraid, for I am your God. I will strengthen you; I will surely help you; I will uphold you with My righteous right hand.', reference: 'Isaiah 41:10' },
  },
  {
    id: 'what-if-worst',
    thought: 'What if the worst happens?',
    category: 'fear',
    truth: 'Hard things do happen, and God doesn’t pretend otherwise. But even in the darkest valley, He walks beside you, and He does not leave.',
    verse: { text: 'Even though I walk through the valley of the shadow of death, I will fear no evil, for You are with me; Your rod and Your staff, they comfort me.', reference: 'Psalm 23:4' },
  },
  {
    id: 'stay-on-guard',
    thought: 'I have to stay on guard or something will go wrong.',
    category: 'fear',
    truth: 'God is the one who keeps watch, and He never sleeps. You can be careful and still set down the job of guarding everything.',
    verse: { text: 'He will not allow your foot to slip; your Protector will not slumber. Behold, the Protector of Israel will neither slumber nor sleep.', reference: 'Psalm 121:3–4' },
  },

  // ---- Control ----
  {
    id: 'all-on-me',
    thought: 'It’s all on me.',
    category: 'control',
    truth: 'God holds all things together, including the things you are holding. You have a part to play, but you are not the one keeping the world turning.',
    verse: { text: 'He is before all things, and in Him all things hold together.', reference: 'Colossians 1:17' },
  },
  {
    id: 'if-i-rest',
    thought: 'If I rest, everything will fall apart.',
    category: 'control',
    truth: 'God keeps working while you sleep. Rest is not giving up; it is trusting that He is the one who builds and keeps what matters.',
    verse: { text: 'Unless the LORD builds the house, its builders labor in vain; unless the LORD protects the city, its watchmen stand guard in vain.', reference: 'Psalm 127:1' },
  },
  {
    id: 'need-to-know',
    thought: 'I need to know how this turns out.',
    category: 'control',
    truth: 'God rarely shows the whole road at once, but He is directing every step of it. You can plan, and still let Him lead.',
    verse: { text: 'A man’s heart plans his course, but the LORD determines his steps.', reference: 'Proverbs 16:9' },
  },
  {
    id: 'worry-is-responsible',
    thought: 'If I stop worrying, I’m not taking it seriously.',
    category: 'control',
    truth: 'God invites you to take it seriously by praying about it. Bringing it to Him is not careless; it puts it in the strongest hands there are.',
    verse: { text: 'Be anxious for nothing, but in everything, by prayer and petition, with thanksgiving, present your requests to God.', reference: 'Philippians 4:6' },
  },

  // ---- Shame ----
  {
    id: 'god-disappointed',
    thought: 'God is disappointed in me.',
    category: 'shame',
    truth: 'God knows everything about you and still calls you His child. In Christ, He looks at you with love, not a sigh.',
    verse: { text: 'Behold what manner of love the Father has given to us, that we should be called children of God. And that is what we are!', reference: '1 John 3:1' },
  },
  {
    id: 'gone-too-far',
    thought: 'I’ve gone too far this time.',
    category: 'shame',
    truth: 'No one has wandered further than God’s mercy can reach. Like the father in Jesus’ story, He runs toward the one coming home.',
    verse: { text: 'But while he was still in the distance, his father saw him and was filled with compassion. He ran to his son, embraced him, and kissed him.', reference: 'Luke 15:20' },
  },
  {
    id: 'if-they-knew',
    thought: 'If people really knew me, they’d leave.',
    category: 'shame',
    truth: 'God does know you, all of it, and He has not left. He loved you at your worst, not after you cleaned up.',
    verse: { text: 'But God proves His love for us in this: While we were still sinners, Christ died for us.', reference: 'Romans 5:8' },
  },
  {
    id: 'never-change',
    thought: 'I’ll never change.',
    category: 'shame',
    truth: 'Change is God’s work in you, and He finishes what He starts. It may be slower than you want, but He has not given up on you.',
    verse: { text: 'Being confident of this, that He who began a good work in you will carry it on to completion until the day of Christ Jesus.', reference: 'Philippians 1:6' },
  },
  {
    id: 'dont-deserve-forgiveness',
    thought: 'I don’t deserve to be forgiven.',
    category: 'shame',
    truth: 'None of us does, and that is what makes it grace. God is faithful to forgive the one who comes to Him honestly, every time.',
    verse: { text: 'If we confess our sins, He is faithful and just to forgive us our sins and to cleanse us from all unrighteousness.', reference: '1 John 1:9' },
  },

  // ---- Future ----
  {
    id: 'best-days-behind',
    thought: 'My best days are behind me.',
    category: 'future',
    truth: 'God is not finished with your story. He is still doing new things, even in places that look like wilderness.',
    verse: { text: 'Behold, I am about to do something new; even now it is coming. Do you not see it? Indeed, I will make a way in the wilderness and streams in the desert.', reference: 'Isaiah 43:19' },
  },
  {
    id: 'always-feel-like-this',
    thought: 'I’ll always feel like this.',
    category: 'future',
    truth: 'What you feel is real, and God is with you in it. But nights end, and He is the God who brings the morning.',
    verse: { text: 'Weeping may stay the night, but joy comes in the morning.', reference: 'Psalm 30:5' },
  },
  {
    id: 'missed-my-chance',
    thought: 'I’ve missed my chance.',
    category: 'future',
    truth: 'God can redeem time you think is lost. One closed door has not undone His plans for you.',
    verse: { text: 'I will repay you for the years eaten by locusts.', reference: 'Joel 2:25' },
  },
  {
    id: 'alone-forever',
    thought: 'What if I’m alone forever?',
    category: 'future',
    truth: 'Loneliness is real and it hurts, and God sees it. He has promised never to leave you, and He makes a home for the lonely among His people.',
    verse: { text: 'God settles the lonely in families.', reference: 'Psalm 68:6' },
  },

  // ---- People ----
  {
    id: 'everyone-judging',
    thought: 'Everyone is judging me.',
    category: 'people',
    truth: 'Only one Judge has the final word about you, and in Christ He has already spoken it. Other people’s opinions are real, but they are not the verdict.',
    verse: { text: 'Therefore, there is now no condemnation for those who are in Christ Jesus.', reference: 'Romans 8:1' },
  },
  {
    id: 'keep-everyone-happy',
    thought: 'I have to keep everyone happy.',
    category: 'people',
    truth: 'God asks you to love people, not to manage their moods. You live for His approval, which you already have in Christ, and that frees you to say no kindly.',
    verse: { text: 'Am I now seeking the approval of men, or of God? Or am I striving to please men? If I were still trying to please men, I would not be a servant of Christ.', reference: 'Galatians 1:10' },
  },
  {
    id: 'never-forgive-me',
    thought: 'They’ll never forgive me.',
    category: 'people',
    truth: 'You can’t make someone forgive you, and God doesn’t ask you to. You can receive His forgiveness, own your part, and leave the rest with Him.',
    verse: { text: 'If it is possible on your part, live at peace with everyone.', reference: 'Romans 12:18' },
  },
  {
    id: 'dont-fit-in',
    thought: 'I don’t fit in anywhere.',
    category: 'people',
    truth: 'In Christ, God has made you part of His own household. You belong to Him, even on the days you can’t yet feel it with people.',
    verse: { text: 'Therefore you are no longer strangers and foreigners, but fellow citizens with the saints and members of God’s household.', reference: 'Ephesians 2:19' },
  },
  {
    id: 'cant-trust-anyone',
    thought: 'I can’t trust anyone.',
    category: 'people',
    truth: 'People have let you down, and that wound is real. God has never forsaken anyone who seeks Him, and He can teach you, slowly and wisely, to trust again.',
    verse: { text: 'Those who know Your name trust in You, for You, O LORD, have not forsaken those who seek You.', reference: 'Psalm 9:10' },
  },

  // ---- Body ----
  {
    id: 'hate-my-body',
    thought: 'I hate my body.',
    category: 'body',
    truth: 'God made your body with care and He is not ashamed of it. You can bring Him what you feel about it, and let Him tell you what He thinks.',
    verse: { text: 'I praise You, for I am fearfully and wonderfully made. Marvelous are Your works, and I know this very well.', reference: 'Psalm 139:14' },
  },
  {
    id: 'valuable-if-i-look',
    thought: 'I only matter if I look a certain way.',
    category: 'body',
    truth: 'God doesn’t look at you the way the world does. He sees your heart, and He loves what He sees in the one He made.',
    verse: { text: 'For man sees the outward appearance, but the LORD sees the heart.', reference: '1 Samuel 16:7' },
  },
  {
    id: 'body-failing',
    thought: 'My body is failing me.',
    category: 'body',
    truth: 'Losing strength or health is a real grief, and God does not ask you to pretend. He is renewing you on the inside, and one day He will raise your body whole.',
    verse: { text: 'Therefore we do not lose heart. Though our outer self is wasting away, yet our inner self is being renewed day by day.', reference: '2 Corinthians 4:16' },
  },
  {
    id: 'too-tired-for-god',
    thought: 'I’m too tired to be any use to God.',
    category: 'body',
    truth: 'God isn’t waiting for you to have more energy. He gives strength to the faint, and He is glad to meet you right here, tired as you are.',
    verse: { text: 'He gives power to the faint and increases the strength of the weak.', reference: 'Isaiah 40:29' },
  },

  // ---- Money ----
  {
    id: 'never-enough-money',
    thought: 'There will never be enough.',
    category: 'money',
    truth: 'God is your provider, and He knows exactly what you need. Money worries are real; you can bring them to Him today, one need at a time.',
    verse: { text: 'And my God will supply all your needs according to His glorious riches in Christ Jesus.', reference: 'Philippians 4:19' },
  },
  {
    id: 'fine-once-i-have-more',
    thought: 'I’ll be okay once I have more.',
    category: 'money',
    truth: 'God Himself is what we are looking for underneath wanting more. He has promised never to leave you, and that is a deeper security than any balance.',
    verse: { text: 'Keep your lives free from the love of money and be content with what you have, for God has said: “Never will I leave you, never will I forsake you.”', reference: 'Hebrews 13:5' },
  },
  {
    id: 'cant-afford-generous',
    thought: 'I can’t afford to be generous.',
    category: 'money',
    truth: 'God is generous first, and He is able to give you what you need to give. Generosity can start very small: time, attention, a meal, a little shared.',
    verse: { text: 'And God is able to make all grace abound to you, so that in all things, at all times, having all that you need, you will abound in every good work.', reference: '2 Corinthians 9:8' },
  },
  {
    id: 'ruined-money',
    thought: 'I’ve made a mess of my money and it can’t be fixed.',
    category: 'money',
    truth: 'God cares about you more than about the mess. Bring Him the whole of it, then take the next honest step with Him, and get help if you need it.',
    verse: { text: 'Cast all your anxiety on Him, because He cares for you.', reference: '1 Peter 5:7' },
  },

  // ---- Faith ----
  {
    id: 'god-far-away',
    thought: 'God feels far away.',
    category: 'faith',
    truth: 'Feelings come and go, but God’s nearness doesn’t depend on them. He is not far from you, even now.',
    verse: { text: 'God intended that they would seek Him and perhaps reach out for Him and find Him, though He is not far from each one of us.', reference: 'Acts 17:27' },
  },
  {
    id: 'prayers-dont-matter',
    thought: 'My prayers don’t make any difference.',
    category: 'faith',
    truth: 'God hears every prayer you pray. His answers may not look like you expect, but you are never talking to an empty room.',
    verse: { text: 'And this is the confidence that we have before Him: If we ask anything according to His will, He hears us.', reference: '1 John 5:14' },
  },
  {
    id: 'not-good-enough-christian',
    thought: 'I’m not a good enough Christian.',
    category: 'faith',
    truth: 'Following Jesus was never a performance. God saved you by His mercy, not your effort, and He keeps you the same way.',
    verse: { text: 'He saved us, not by the righteous deeds we had done, but according to His mercy, through the washing of new birth and renewal by the Holy Spirit.', reference: 'Titus 3:5' },
  },
  {
    id: 'doubt-means-lost-faith',
    thought: 'If I have doubts, I must not really believe.',
    category: 'faith',
    truth: 'Jesus did not turn away the father who brought Him both faith and doubt. You can bring God your questions; He is not threatened by them.',
    verse: { text: 'I do believe; help my unbelief!', reference: 'Mark 9:24' },
  },
  {
    id: 'god-cant-use-me',
    thought: 'God could never use someone like me.',
    category: 'faith',
    truth: 'God has always loved to work through people the world overlooks. Your weakness is not a barrier to Him; it is often where He shows Himself.',
    verse: { text: 'But God chose the foolish things of the world to shame the wise; God chose the weak things of the world to shame the strong.', reference: '1 Corinthians 1:27' },
  },
  {
    id: 'god-angry-with-me',
    thought: 'God is angry with me.',
    category: 'faith',
    truth: 'God has told us what He is like: compassionate, gracious, and slow to anger. Come to Him as you are, and you will find mercy waiting.',
    verse: { text: 'The LORD is compassionate and gracious, slow to anger, abounding in loving devotion.', reference: 'Psalm 103:8' },
  },
];
