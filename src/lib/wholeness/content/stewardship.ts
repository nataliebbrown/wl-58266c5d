// ============ Living whole: Stewardship, 30 days (money) ============
//
// DRAFT until reviewed. Hand-written, stored. Scripture: Berean Standard Bible, word for word.
// The money area stays high-level on purpose: no amounts, no figures, no percentages, no budgets
// with numbers, no bank or app linking. Giving is never linked to getting.

import type { Journey } from '../types';

const DEBT_HELP =
  'If your debts feel unmanageable, you are not alone, and you do not have to carry this by yourself. Free, trustworthy debt advice exists in most places, and asking for it is wise, not shameful.';

export const STEWARDSHIP: Journey = {
  id: 'stewardship',
  area: 'money',
  name: 'Stewardship: 30 days',
  description: 'Thirty days of learning to hold money with open hands before a generous God.',
  intro:
    'Everything you have comes from God, and He is the giver who never runs out. Over these thirty days you will look at money in His presence: what is His, what is enough, what it means to give, to work and to rest, and where your treasure really is. There are no figures here and nothing to add up. Just you, God, and what He has placed in your hands. Go at your own pace. Missed days are fine; pick up wherever you are.',
  minutesPerDay: 7,
  closing:
    'You have spent thirty days looking at money in the light of God. He owns it all, He is enough, He gave His Son, and He is your treasure. Keep your weekly moment with Him. Hold things loosely and hold Him close. “For where your treasure is, there your heart will be also.” (Matthew 6:21)',
  parts: [
    {
      id: 'stewardship',
      name: '30 days of stewardship',
      intro:
        'Five weeks: Everything is His. Enough. Open hands. Work, rest and wisdom. Treasure in heaven. The last two days help you set up the year ahead with God.',
      days: [
        // ---------- Week 1: Everything is His (Days 1–6) ----------
        {
          title: 'The earth is the LORD’s',
          teaching:
            'Before we talk about money, we start with God. He made everything, and everything still belongs to Him. Not most things. All of it: the world, the people in it, and everything you call yours.\n\nThis is not a threat. It is a relief. If everything is His, then you are not the owner who has to hold it all together. You are a trusted steward, caring for what belongs to a good and generous Father.\n\nToday, simply notice the things around you and remember whose they are.',
          passage: {
            text: 'The earth is the LORD’s, and the fullness thereof, the world and all who dwell therein.',
            reference: 'Psalm 24:1',
          },
          steps: [
            {
              id: 'notice',
              kind: 'pause',
              seconds: 40,
              title: 'Look around',
              prompt: 'Look slowly around the room you are in. Everything you see is His.',
              hint: 'Let the words settle: the earth is the LORD’s.',
            },
            {
              id: 'grateful',
              kind: 'write',
              title: 'What you have',
              prompt: 'List some of the things you are grateful to own, and thank God for each one.',
              hint: 'Ordinary things count: a bed, a coat, a kettle, a phone.',
              placeholder: 'Thank You for…',
            },
          ],
          action: 'As you use something today, say quietly, “This is Yours, Lord. Thank You.”',
        },
        {
          title: 'Yours, O LORD',
          teaching:
            'King David spoke these words as his people brought gifts to build the temple. At the moment they were giving the most, he did not praise their generosity. He praised God.\n\nGod is great, powerful, glorious and majestic, and everything in heaven and on earth belongs to Him. When we start with His greatness, money shrinks to its proper size. It is real and it matters, but it is not king. He is.\n\nWorship is the first act of stewardship.',
          passage: {
            text: 'Yours, O LORD, is the greatness and the power and the glory and the splendor and the majesty, for everything in heaven and on earth belongs to You. Yours, O LORD, is the kingdom, and You are exalted as head over all.',
            reference: '1 Chronicles 29:11',
          },
          steps: [
            {
              id: 'praise',
              kind: 'write',
              title: 'Praise Him',
              prompt: 'Write a few lines of praise to God, using David’s words as a starting point.',
              placeholder: 'Yours, O LORD, is…',
              verse: {
                text: 'Yours, O LORD, is the kingdom, and You are exalted as head over all.',
                reference: '1 Chronicles 29:11',
              },
            },
            {
              id: 'size',
              kind: 'write',
              title: 'Its proper size',
              prompt: 'Where has money felt bigger than it should in your life lately?',
              hint: 'Be honest. He already knows, and He is kind.',
              placeholder: 'Lately money has felt…',
            },
          ],
          action: 'Pray David’s words aloud once today, wherever you are.',
        },
        {
          title: 'It all comes from You',
          teaching:
            'David goes on: riches and honor come from God, and He rules over all. Whatever you have, little or much, did not start with you. Your health, your skills, your opportunities, the people who helped you: each one is a gift.\n\nThis does not mean God gives more to those who please Him more. Scripture is clear that faithful people are sometimes poor and that wealth is not a sign of His favor. It means that whatever is in your hands came from His.\n\nDavid’s response is simple: “We give You thanks.” Gratitude is how a steward says, “I know whose this is.”',
          passage: {
            text: 'Both riches and honor come from You, and You are the ruler over all. In Your hands are power and might to exalt and give strength to all. Now therefore, our God, we give You thanks, and we praise Your glorious name.',
            reference: '1 Chronicles 29:12–13',
          },
          steps: [
            {
              id: 'gifts-behind',
              kind: 'write',
              title: 'The gifts behind the gifts',
              prompt: 'What gifts from God made it possible for you to earn, receive or have what you have?',
              hint: 'Your mind, your hands, a teacher, a friend, a door that opened.',
              placeholder: 'You gave me…',
            },
            {
              id: 'thanks',
              kind: 'read',
              title: 'Give thanks',
              prompt: 'Pray this slowly.',
              body: 'Father, everything I have came from Your hand. My work, my strength, my home, my daily bread. I did not make any of it from nothing. Thank You. I praise Your glorious name. Amen.',
            },
          ],
          action: 'Thank one person today who helped you get where you are.',
        },
        {
          title: 'From Your own hand',
          teaching:
            'David asks a humble question: who are we, that we could give anything to God? And he answers it himself. Everything comes from Him, so when we give, we are only handing back what He first gave us.\n\nThis takes the pride out of giving and the fear out of it too. You are not losing what is yours. You are returning what is His, to the One who has never stopped giving to you.\n\nGod does not need our gifts. He delights to let us share in His generosity.',
          passage: {
            text: 'But who am I, and who are my people, that we should be able to give as generously as this? For everything comes from You, and from Your own hand we have given to You.',
            reference: '1 Chronicles 29:14',
          },
          steps: [
            {
              id: 'hand',
              kind: 'pause',
              seconds: 30,
              title: 'Open your hands',
              prompt: 'Rest your hands open, palms up. Everything in them came from Him.',
            },
            {
              id: 'hold',
              kind: 'write',
              title: 'Holding tightly',
              prompt: 'Is there anything you hold so tightly that giving it back to God feels hard?',
              placeholder: 'I find it hard to open my hand over…',
            },
          ],
          action: 'Give something away today, however small, and tell God it was His first.',
        },
        {
          title: 'Given and taken',
          teaching:
            'Job lost almost everything in a single day. His response is one of the most startling in Scripture: he worshiped. He did not pretend it did not hurt. He tore his robe and fell to the ground. But he still blessed the name of the LORD.\n\nIf everything is God’s, then He is still good when things are taken away. That is not easy, and it is not meant to be said glibly to someone in pain. But it is solid ground. Our security was never in what we had. It was always in Him.\n\nIf you have lost something lately, bring it to Him honestly today.',
          passage: {
            text: '“Naked I came from my mother’s womb, and naked I will return. The LORD gave, and the LORD has taken away. Blessed be the name of the LORD.”',
            reference: 'Job 1:21',
          },
          steps: [
            {
              id: 'loss',
              kind: 'write',
              title: 'What has been taken',
              prompt: 'Has anything been taken from you, or do you fear losing something? Tell God about it.',
              hint: 'You can lament and trust at the same time. Job did.',
              placeholder: 'Lord, I…',
            },
            {
              id: 'still-good',
              kind: 'read',
              title: 'Still blessed',
              prompt: 'Pray this slowly, as much as you can mean it today.',
              body: 'LORD, You gave, and You are still good. Whatever I have or lose, You remain. Blessed be Your name. Amen.',
            },
          ],
        },
        {
          title: 'Faithful with little',
          teaching:
            'A steward is someone trusted with another person’s goods. Peter says we are stewards of God’s grace, and Jesus says that faithfulness begins with little things.\n\nYou do not need to have much to be a faithful steward. You only need to care for what you have been given, in the way the Owner would want. A coin, an hour, a skill, a kindness: all of it is entrusted.\n\nThis week you have remembered that everything is His. Next week we will learn what it means to have enough.',
          passage: {
            text: 'As good stewards of the manifold grace of God, each of you should use whatever gift he has received to serve one another.',
            reference: '1 Peter 4:10',
          },
          steps: [
            {
              id: 'entrusted',
              kind: 'write',
              title: 'What is entrusted',
              prompt: 'Name a few small things God has entrusted to you this week.',
              placeholder: 'You have trusted me with…',
              verse: {
                text: 'Whoever is faithful with very little will also be faithful with much, and whoever is dishonest with very little will also be dishonest with much.',
                reference: 'Luke 16:10',
              },
            },
            {
              id: 'serve',
              kind: 'write',
              title: 'To serve',
              prompt: 'How could one of those things serve someone else this week?',
              placeholder: 'I could use…',
            },
          ],
          action: 'Take care of one small thing you own today, as if looking after it for a friend.',
        },

        // ---------- Week 2: Enough (Days 7–12) ----------
        {
          title: 'Great gain',
          teaching:
            'God is our portion, and in Him we have more than enough. That is why Paul can say that godliness with contentment is great gain. Not money with contentment. Godliness: a life turned toward God.\n\nWe came into the world with nothing and we will leave with nothing. In between, God provides what we need. Contentment is not pretending we have no needs. It is trusting that the One who meets them is enough.\n\nThis week is about enough.',
          passage: {
            text: 'Of course, godliness with contentment is great gain. For we brought nothing into the world, so we cannot carry anything out of it. But if we have food and clothing, we will be content with these.',
            reference: '1 Timothy 6:6–8',
          },
          steps: [
            {
              id: 'enough',
              kind: 'write',
              title: 'Already enough',
              prompt: 'Where in your life do you already have enough today?',
              placeholder: 'Today I have enough…',
            },
            {
              id: 'more',
              kind: 'write',
              title: 'The pull of more',
              prompt: 'Where do you feel the pull of “a little more and then I’ll be content”?',
              hint: 'Bring it to God without judging yourself.',
              placeholder: 'I keep thinking I need…',
            },
          ],
          action: 'Notice one moment today when you want something, and pause to thank God for what you have.',
        },
        {
          title: 'A snare and a root',
          teaching:
            'Paul does not say money is evil. He says the love of money is a root of all kinds of evil. Money is a tool. Loving it is the trap.\n\nWanting to be rich can quietly pull a heart away from God. It promises security, worth and freedom, which are things only He can truly give. People who chase it, Paul says, end up pierced with many sorrows.\n\nGod warns us because He loves us. He would rather we had Him than anything that could ruin us.',
          passage: {
            text: 'Those who want to be rich, however, fall into temptation and become ensnared by many foolish and harmful desires that plunge them into ruin and destruction. For the love of money is the root of all kinds of evil. By craving it, some have wandered away from the faith and pierced themselves with many sorrows.',
            reference: '1 Timothy 6:9–10',
          },
          steps: [
            {
              id: 'promises',
              kind: 'write',
              title: 'What money promises',
              prompt: 'What does money promise you that only God can really give?',
              hint: 'Safety? Worth? Freedom? Respect?',
              placeholder: 'Money promises me…',
            },
            {
              id: 'turn',
              kind: 'read',
              title: 'Turn back',
              prompt: 'Pray this slowly.',
              body: 'Lord, guard my heart from loving money. Where I have looked to it for what only You can give, I turn back to You. You are my security and my worth. Amen.',
            },
          ],
        },
        {
          title: 'Two masters',
          teaching:
            'Jesus speaks of money as if it were a rival god. It asks to be served, trusted and obeyed. And Jesus is clear: you cannot serve both.\n\nThis is not a call to fear money but to put it in its place. When God is Master, money becomes a servant. It can be used for good, given away, saved wisely and enjoyed with thanks, because it no longer rules us.\n\nAsk yourself gently today: who is giving the orders?',
          passage: {
            text: 'No one can serve two masters: Either he will hate the one and love the other, or he will be devoted to the one and despise the other. You cannot serve both God and money.',
            reference: 'Matthew 6:24',
          },
          steps: [
            {
              id: 'orders',
              kind: 'write',
              title: 'Who gives the orders',
              prompt: 'Think of a recent decision about money. Who was giving the orders: God, money, or fear?',
              placeholder: 'When I decided…',
            },
            {
              id: 'master',
              kind: 'pause',
              seconds: 30,
              title: 'One Master',
              prompt: 'Rest in this: you belong to God, and He is a kind Master.',
            },
          ],
          action: 'Before one purchase today, pray: “Lord, You are my Master. Is this good?”',
        },
        {
          title: 'Look at the birds',
          teaching:
            'Jesus points to the birds and the lilies. They do not worry, and your heavenly Father cares for them. Are you not much more valuable than they?\n\nMoney worry is real, and Jesus does not mock it. He answers it with a Person: your Father, who knows what you need. Worry assumes we are alone. Jesus says we are not.\n\nSeeking His kingdom first does not mean ignoring our needs. It means bringing them to the One who already knows them.',
          passage: {
            text: 'Therefore I tell you, do not worry about your life, what you will eat or drink; or about your body, what you will wear. Is not life more than food, and the body more than clothes? Look at the birds of the air: They do not sow or reap or gather into barns, and yet your heavenly Father feeds them. Are you not much more valuable than they?',
            reference: 'Matthew 6:25–26',
          },
          steps: [
            {
              id: 'worries',
              kind: 'write',
              title: 'Name the worries',
              prompt: 'What money worries are you carrying? Name them to your Father.',
              placeholder: 'Father, I am worried about…',
            },
            {
              id: 'seek',
              kind: 'read',
              title: 'Seek first',
              prompt: 'Read these words of Jesus slowly, then hand the worries to Him.',
              body: '“For the Gentiles strive after all these things, and your heavenly Father knows that you need them. But seek first the kingdom of God and His righteousness, and all these things will be added unto you.” (Matthew 6:32–33)\n\nFather, You know what I need. I give these worries to You. Amen.',
            },
          ],
          action: 'Spend a few minutes outside today and watch the birds, or a plant, and remember your Father.',
        },
        {
          title: 'Never will I leave you',
          teaching:
            'The writer of Hebrews gives a surprising reason to be content: not because we have enough things, but because God has promised never to leave us.\n\nThe love of money is often fear underneath: fear of being alone, unprotected, without help. God answers that fear with His presence. Whatever you have or lack, you will never be without Him.\n\nContentment grows when we trust His company more than our circumstances.',
          passage: {
            text: 'Keep your lives free from the love of money and be content with what you have, for God has said: “Never will I leave you, never will I forsake you.”',
            reference: 'Hebrews 13:5',
          },
          steps: [
            {
              id: 'fear',
              kind: 'write',
              title: 'Under the worry',
              prompt: 'What fear sits underneath your wanting more?',
              placeholder: 'I am afraid that…',
            },
            {
              id: 'promise',
              kind: 'pause',
              seconds: 45,
              title: 'His promise',
              prompt: 'Repeat slowly: “Never will I leave you, never will I forsake you.”',
              hint: 'Let Him say it to you.',
            },
          ],
        },
        {
          title: 'The secret of contentment',
          teaching:
            'Paul knew both plenty and need. He had learned, and it was learned, not instant, to be content in both. His secret was not a technique. It was Christ: “I can do all things through Christ who gives me strength.”\n\nThat famous verse is about contentment. Christ gives strength to live with little and strength to live with much without being ruled by either.\n\nYou do not have to master contentment this week. You can begin to learn it, with Him.',
          passage: {
            text: 'I am not saying this out of need, for I have learned to be content regardless of my circumstances. I know how to live humbly, and I know how to abound. In any and every situation I have learned the secret of being filled and being hungry, of having plenty and having need. I can do all things through Christ who gives me strength.',
            reference: 'Philippians 4:11–13',
          },
          steps: [
            {
              id: 'season',
              kind: 'write',
              title: 'Your season',
              prompt: 'Is this a season of plenty or of need for you? What would contentment look like in it?',
              placeholder: 'In this season, contentment would look like…',
            },
            {
              id: 'strength',
              kind: 'read',
              title: 'Strength from Christ',
              prompt: 'Pray this slowly.',
              body: 'Lord Jesus, teach me the secret of being content. In plenty, keep me humble and generous. In need, keep me trusting. Give me Your strength for this season. Amen.',
            },
          ],
          action: 'Go one day without buying anything you do not need, and give thanks when you notice the urge.',
        },

        // ---------- Week 3: Open hands (Days 13–18) ----------
        {
          title: 'He became poor',
          teaching:
            'All Christian giving starts here: Jesus, who was rich beyond measure, became poor for your sake. He left glory, took on flesh, and gave His own life, so that you could be made rich in Him.\n\nWe do not give to earn God’s love or to get something back. We give because we have been given to. Generosity is grace flowing through us.\n\nThis week is about open hands. It begins with looking at His.',
          passage: {
            text: 'For you know the grace of our Lord Jesus Christ, that though He was rich, yet for your sake He became poor, so that you through His poverty might become rich.',
            reference: '2 Corinthians 8:9',
          },
          steps: [
            {
              id: 'look',
              kind: 'pause',
              seconds: 45,
              title: 'Look at Jesus',
              prompt: 'Picture Jesus with open hands, giving Himself for you. Stay there for a moment.',
            },
            {
              id: 'riches',
              kind: 'write',
              title: 'Made rich',
              prompt: 'In what ways has Jesus made you rich?',
              hint: 'Forgiveness, belonging, hope, His Spirit, a family of faith.',
              placeholder: 'Through You I have…',
            },
          ],
          action: 'Thank Jesus today for one thing He gave up for you.',
        },
        {
          title: 'They gave themselves first',
          teaching:
            'The churches of Macedonia were suffering and very poor. Yet joy overflowed into generosity. They begged to be allowed to give.\n\nHow? Paul says they gave themselves first to the Lord. Generosity with money flowed out of belonging to God. When He has your heart, your hands open more easily.\n\nGiving is not first about money. It is about surrender.',
          passage: {
            text: 'In the terrible ordeal they suffered, their abundant joy and deep poverty overflowed into rich generosity. For I testify that they gave according to their ability and even beyond it. Of their own accord, they earnestly pleaded with us for the privilege of sharing in this service to the saints. And not only did they do as we expected, but they gave themselves first to the Lord and then to us, through the will of God.',
            reference: '2 Corinthians 8:2–5',
          },
          steps: [
            {
              id: 'surrender',
              kind: 'read',
              title: 'Give yourself first',
              prompt: 'Pray this slowly.',
              body: 'Lord, before I give anything else, I give You myself. My time, my plans, my money, my heart. They are Yours. Make me joyfully generous. Amen.',
            },
            {
              id: 'joy',
              kind: 'write',
              title: 'Joyful giving',
              prompt: 'When have you given something and felt real joy? What made it joyful?',
              placeholder: 'I remember giving…',
            },
          ],
        },
        {
          title: 'According to what you have',
          teaching:
            'God does not measure gifts the way we do. Paul says a gift is acceptable according to what one has, not according to what one does not have. Jesus watched a poor widow give two small coins and said she gave more than all the rich.\n\nSo you never need to feel ashamed that your gift is small, or proud that it is large. God sees the heart behind the hand.\n\nWhatever you have, you can be generous with it. Time, attention, skill, hospitality and possessions are all gifts you can give.',
          passage: {
            text: 'For if the eagerness is there, the gift is acceptable according to what one has, not according to what he does not have.',
            reference: '2 Corinthians 8:12',
          },
          steps: [
            {
              id: 'widow',
              kind: 'read',
              title: 'The widow’s gift',
              prompt: 'Read slowly and notice what Jesus notices.',
              body: '“Truly I tell you,” He said, “this poor widow has put in more than all the others. For they all contributed out of their surplus, but she out of her poverty has put in all she had to live on.” (Luke 21:3–4)',
            },
            {
              id: 'what-i-have',
              kind: 'write',
              title: 'What you have to give',
              prompt: 'Apart from money, what do you have that you could give this week?',
              placeholder: 'I could give…',
            },
          ],
          action: 'Give something that is not money today: an hour, a meal, a skill or your full attention.',
        },
        {
          title: 'A cheerful giver',
          teaching:
            'God loves a cheerful giver. Not a pressured one, not a guilty one, not a reluctant one. Paul says each person should give what they have decided in their heart.\n\nThis means giving is personal and prayerful. It is decided between you and God, not by comparison or pressure. Many Christians give a regular portion first, as an act of worship and trust. What that looks like for you is something to settle with Him.\n\nGod is not after your money. He is after your joy in Him, and cheerful giving is one of the places it shows.',
          passage: {
            text: 'Each one should give what he has decided in his heart to give, not out of regret or compulsion. For God loves a cheerful giver.',
            reference: '2 Corinthians 9:7',
          },
          steps: [
            {
              id: 'heart',
              kind: 'write',
              title: 'What your heart says',
              prompt: 'When you think about giving, what do you feel? Joy, guilt, fear, pressure? Tell God honestly.',
              placeholder: 'When I think about giving I feel…',
            },
            {
              id: 'ask',
              kind: 'pause',
              seconds: 45,
              title: 'Ask Him',
              prompt: 'Ask God quietly: “Where would You love me to give, gladly?” Then listen.',
            },
          ],
        },
        {
          title: 'Overflowing in thanks',
          teaching:
            'Paul shows where generosity ends up: not in the giver, and not even in the person helped, but in thanksgiving to God. Your gift meets someone’s need, and that person thanks God. Generosity becomes worship.\n\nAnd Paul finishes by pointing past every human gift to the greatest one: God’s own indescribable gift, His Son.\n\nWhen we give, we join a story much bigger than our gift. It is God’s generosity, moving through His people, returning as praise to Him.',
          passage: {
            text: 'For this ministry of service is not only supplying the needs of the saints but is also overflowing in many expressions of thanksgiving to God.',
            reference: '2 Corinthians 9:12',
          },
          steps: [
            {
              id: 'helped',
              kind: 'write',
              title: 'When you were helped',
              prompt: 'Remember a time someone was generous to you. How did it lead you to thank God?',
              placeholder: 'I remember when…',
            },
            {
              id: 'indescribable',
              kind: 'read',
              title: 'His indescribable gift',
              prompt: 'Read slowly and give thanks.',
              body: '“Thanks be to God for His indescribable gift!” (2 Corinthians 9:15)\n\nFather, thank You for Jesus. Every good gift I give is a small echo of Yours. Amen.',
            },
          ],
          action: 'Thank someone today for a time they were generous to you.',
        },
        {
          title: 'More blessed to give',
          teaching:
            'Paul reminds the Ephesian elders of words Jesus said: it is more blessed to give than to receive. The blessing is not a reward of more money. It is the deep joy of being like God, who is the great Giver.\n\nWhen we give, we taste a little of His own heart. We become more like the Father who gives the sun and rain, and like the Son who gave Himself.\n\nThis week you have looked at open hands. Today, use yours.',
          passage: {
            text: 'In everything, I showed you that by this kind of hard work we must help the weak, remembering the words of the Lord Jesus Himself: ‘It is more blessed to give than to receive.’',
            reference: 'Acts 20:35',
          },
          steps: [
            {
              id: 'who',
              kind: 'write',
              title: 'Someone in need',
              prompt: 'Who is someone near you who could use help this week?',
              hint: 'A neighbor, a colleague, a family member, someone at church.',
              placeholder: 'I think of…',
            },
            {
              id: 'how',
              kind: 'write',
              title: 'How you could help',
              prompt: 'What is one simple way you could help them?',
              placeholder: 'I could…',
            },
          ],
          action: 'Give something away today, quietly, without needing anyone to know.',
        },

        // ---------- Week 4: Work, rest and wisdom (Days 19–24) ----------
        {
          title: 'Work as for the Lord',
          teaching:
            'God is a worker. He made the world and saw that it was good, and He placed people in the garden to cultivate and keep it. Work is not a curse. It is part of bearing His image.\n\nPaul tells us to work with our whole being, as for the Lord. Whether your work is paid or unpaid, seen or unseen, it can be offered to Him. It is the Lord Christ you are serving.\n\nThis week is about the practical side of stewardship: work, saving, planning, debt, counsel and rest, all in His presence.',
          passage: {
            text: 'Whatever you do, work at it with your whole being, as for the Lord and not for men, because you know that you will receive an inheritance from the Lord as your reward. It is the Lord Christ you are serving.',
            reference: 'Colossians 3:23–24',
          },
          steps: [
            {
              id: 'work',
              kind: 'write',
              title: 'Your work',
              prompt: 'What work fills your days, paid or unpaid? How could you offer it to the Lord?',
              placeholder: 'My work is…',
            },
            {
              id: 'offer',
              kind: 'read',
              title: 'Offer it',
              prompt: 'Pray this slowly.',
              body: 'Lord Christ, I offer You my work today. The tasks I enjoy and the ones I dread. Let me do them for You, with my whole heart. Amen.',
            },
          ],
          action: 'Before you start work today, pause and say, “This is for You, Lord.”',
        },
        {
          title: 'Walk like the ant',
          teaching:
            'God made the world with seasons: summer and winter, harvest and waiting. Proverbs points to the ant, who quietly prepares in the good season for the lean one.\n\nSaving is not hoarding, and it is not a lack of trust. Joseph stored grain in Egypt and saved many lives. Setting something aside can be an act of wisdom and care for others, as long as our trust stays in God and not in the store.\n\nThe question is not how much, but whose: is your saving held in His hands?',
          passage: {
            text: 'Walk in the manner of the ant, O slacker; observe its ways and become wise. Without a commander, without an overseer or ruler, it prepares its provisions in summer; it gathers its food at harvest.',
            reference: 'Proverbs 6:6–8',
          },
          steps: [
            {
              id: 'season',
              kind: 'write',
              title: 'Your season',
              prompt: 'Does this feel like a season to set something aside, or a season of simply getting through? Tell God.',
              placeholder: 'Right now I…',
            },
            {
              id: 'trust',
              kind: 'write',
              title: 'Trust and wisdom',
              prompt: 'Where do you tend to lean: saving out of fear, or not preparing at all? What would trusting God look like?',
              placeholder: 'I tend to…',
            },
          ],
          action: 'Ask God for one small, wise step of preparing for the future, and write it down.',
        },
        {
          title: 'Plans in His hands',
          teaching:
            'God is a God of order and purpose. He plans, and He invites us to plan too. Proverbs says the plans of the diligent lead to plenty, and haste leads to poverty.\n\nBut our plans are always held in His hands. A man’s heart plans his course, but the LORD determines his steps. James reminds us to say, “If the Lord is willing.”\n\nSo we plan thoughtfully, and we hold our plans loosely. Good planning is prayer with a pencil.',
          passage: {
            text: 'The plans of the diligent bring plenty, as surely as haste leads to poverty.',
            reference: 'Proverbs 21:5',
          },
          steps: [
            {
              id: 'haste',
              kind: 'write',
              title: 'Haste',
              prompt: 'Is there a money decision you have been rushing, or one you keep avoiding?',
              placeholder: 'I have been…',
            },
            {
              id: 'willing',
              kind: 'read',
              title: 'If the Lord is willing',
              prompt: 'Read slowly, then offer your plans to God.',
              body: '“A man’s heart plans his course, but the LORD determines his steps.” (Proverbs 16:9)\n\nLord, I bring You my plans. Make them wise. Direct my steps. If You are willing, I will do this or that. Amen.',
            },
          ],
          action: 'Take ten quiet minutes to think through one upcoming money decision with God, without rushing.',
        },
        {
          title: 'Naming what you owe',
          teaching:
            'God sees us fully and loves us fully, including the parts of our lives we would rather not look at. Debt is often one of those parts. It can carry shame, fear, or simply a fog we avoid.\n\nScripture is honest: the borrower is slave to the lender. Debt can bind us. But Paul also points to the one debt that never ends: the debt of love. God does not want you crushed. He wants you free, and freedom often starts with looking at things honestly, in His presence.\n\nToday is not about solving anything. It is about naming and praying. ' +
            DEBT_HELP,
          passage: {
            text: 'The rich rule over the poor, and the borrower is slave to the lender.',
            reference: 'Proverbs 22:7',
          },
          steps: [
            {
              id: 'name',
              kind: 'write',
              title: 'Name each one',
              prompt: 'Write down every debt you have, by name only. No amounts. Then pray over each one.',
              hint: 'If you have none, pray for someone you know who is carrying debt.',
              placeholder: 'I owe…',
            },
            {
              id: 'free',
              kind: 'read',
              title: 'Prayer for freedom',
              prompt: 'Pray this slowly.',
              body: 'Father, You see everything I owe, and You do not turn away. Take the shame and fear from me. Give me wisdom, patience and help to walk toward freedom. Amen.',
            },
          ],
          action: 'If debt feels heavy, take one step toward help today: talk to someone you trust, or look for free, trustworthy debt advice.',
        },
        {
          title: 'Many advisers',
          teaching:
            'God never meant us to live alone. He made us for family and community, and He often guides us through other people.\n\nProverbs says plans fail for lack of counsel, but with many advisers they succeed. Money is one of the hardest things to talk about, and one of the places we most need help. Carrying one another’s burdens includes these burdens too.\n\nAsking for advice is not weakness. It is humility, and God gives grace to the humble. ' +
            DEBT_HELP,
          passage: {
            text: 'Plans fail for lack of counsel, but with many advisers they succeed.',
            reference: 'Proverbs 15:22',
          },
          steps: [
            {
              id: 'who',
              kind: 'write',
              title: 'Someone you trust',
              prompt: 'Who is someone wise and trustworthy you could talk with about money?',
              placeholder: 'I could talk with…',
            },
            {
              id: 'what',
              kind: 'write',
              title: 'One decision',
              prompt: 'What is one money decision you would like their help with?',
              placeholder: 'I would like help with…',
              verse: {
                text: 'Carry one another’s burdens, and in this way you will fulfill the law of Christ.',
                reference: 'Galatians 6:2',
              },
            },
          ],
          action: 'Talk with someone you trust about one money decision this week.',
        },
        {
          title: 'He rested',
          teaching:
            'God worked for six days and rested on the seventh. He did not rest because He was tired. He rested because the work was good and complete, and He made that rest holy.\n\nThe Sabbath is a weekly reminder that the world does not depend on our earning. Jesus said the Sabbath was made for us. One day in seven, we stop, and we trust that God will provide.\n\nRest is a quiet act of faith. It says: He is God, and I am not.',
          passage: {
            text: 'Remember the Sabbath day by keeping it holy. Six days you shall labor and do all your work, but the seventh day is a Sabbath to the LORD your God, on which you must not do any work, neither you, nor your son or daughter, nor your manservant or maidservant or livestock, nor the foreigner within your gates. For in six days the LORD made the heavens and the earth and the sea and all that is in them, but on the seventh day He rested. Therefore the LORD blessed the Sabbath day and set it apart as holy.',
            reference: 'Exodus 20:8–11',
          },
          steps: [
            {
              id: 'restless',
              kind: 'write',
              title: 'What keeps you from rest',
              prompt: 'What makes it hard for you to stop working or stop thinking about money?',
              placeholder: 'It is hard to rest because…',
            },
            {
              id: 'sleep',
              kind: 'pause',
              seconds: 60,
              title: 'Rest in Him',
              prompt: 'Be still for a minute. You do not have to earn anything right now.',
              verse: {
                text: 'In vain you rise early and stay up late, toiling for bread to eat, for He gives sleep to His beloved.',
                reference: 'Psalm 127:2',
              },
            },
          ],
          action: 'Choose a time this week to stop: no work, no spending, just rest and worship.',
        },

        // ---------- Week 5: Treasure in heaven (Days 25–30) ----------
        {
          title: 'Where your treasure is',
          teaching:
            'God Himself is the great treasure. Jesus tells us not to store up treasure on earth, where it can rust, rot or be stolen, but in heaven, where nothing can touch it.\n\nThen He says something surprising: where your treasure is, your heart will follow. We usually think our heart decides where our money goes. Jesus says it also works the other way. What we invest in, we come to love.\n\nThis last week is about treasure that lasts.',
          passage: {
            text: 'Do not store up for yourselves treasures on earth, where moth and rust destroy, and where thieves break in and steal. But store up for yourselves treasures in heaven, where moth and rust do not destroy, and where thieves do not break in and steal. For where your treasure is, there your heart will be also.',
            reference: 'Matthew 6:19–21',
          },
          steps: [
            {
              id: 'treasure',
              kind: 'write',
              title: 'Your treasure',
              prompt: 'Looking at how you spend your time and money, where would you say your treasure is right now?',
              hint: 'Not to judge yourself. Just to see clearly.',
              placeholder: 'My treasure seems to be…',
            },
            {
              id: 'heart',
              kind: 'write',
              title: 'Where you want your heart',
              prompt: 'Where would you love your heart to be? Tell God.',
              placeholder: 'Lord, I want my heart to be…',
            },
          ],
        },
        {
          title: 'Hope in God',
          teaching:
            'Paul tells Timothy to instruct the rich not to put their hope in wealth, which is uncertain, but in God, who richly provides all things for us to enjoy.\n\nNotice two things. Wealth is uncertain: it can vanish. And God is generous: He gives us good things to enjoy. Christians are not called to despise good gifts, but to enjoy them as gifts, with our hope fixed on the Giver.\n\nBy the standards of most of history, many of us are among “the rich.” These words are for us.',
          passage: {
            text: 'Instruct those who are rich in the present age not to be conceited and not to put their hope in the uncertainty of wealth, but in God, who richly provides all things for us to enjoy.',
            reference: '1 Timothy 6:17',
          },
          steps: [
            {
              id: 'hope',
              kind: 'write',
              title: 'Where hope rests',
              prompt: 'What do you find yourself hoping in for the future?',
              placeholder: 'I find myself hoping in…',
            },
            {
              id: 'enjoy',
              kind: 'write',
              title: 'Gifts to enjoy',
              prompt: 'Name a few good things God has given you simply to enjoy. Thank Him.',
              placeholder: 'Thank You for the joy of…',
            },
          ],
          action: 'Enjoy one good gift today, slowly, and thank God for it.',
        },
        {
          title: 'Rich in good works',
          teaching:
            'Paul goes on: be rich in good works, generous and ready to share. This is how we lay up a firm foundation for the future and take hold of what is truly life.\n\nTrue life is not found in having more but in loving more. God, who gave everything, invites us into that same kind of life: open-handed, ready to share, rich toward others.\n\nThe good works we do do not earn God’s love. They are the shape of a life that has already received it.',
          passage: {
            text: 'Instruct them to do good, to be rich in good works, and to be generous and ready to share, treasuring up for themselves a firm foundation for the future, so that they may take hold of that which is truly life.',
            reference: '1 Timothy 6:18–19',
          },
          steps: [
            {
              id: 'ready',
              kind: 'write',
              title: 'Ready to share',
              prompt: 'What would it look like for you to be “ready to share” this week?',
              placeholder: 'Being ready to share would mean…',
            },
            {
              id: 'life',
              kind: 'read',
              title: 'Truly life',
              prompt: 'Pray this slowly.',
              body: 'Father, I want what is truly life. Make me rich in good works, generous and ready to share, because You have been so generous to me. Amen.',
            },
          ],
          action: 'Share something today: a meal, a ride, a book, your time.',
        },
        {
          title: 'Rich toward God',
          teaching:
            'Jesus told a story about a man whose fields produced so much that he decided to build bigger barns and take life easy. God called him a fool. That very night his life was required of him.\n\nThe man’s problem was not that he was successful or that he planned. It was that he planned as if God did not exist, and stored up for himself alone. He was rich in things and poor toward God.\n\nLife does not consist in the abundance of possessions. It consists in knowing and loving God.',
          passage: {
            text: 'And He said to them, “Watch out! Guard yourselves against every form of greed, for one’s life does not consist in the abundance of his possessions.”',
            reference: 'Luke 12:15',
          },
          steps: [
            {
              id: 'parable',
              kind: 'read',
              title: 'The end of the story',
              prompt: 'Read slowly.',
              body: 'But God said to him, ‘You fool! This very night your life will be required of you. Then who will own what you have accumulated?’ This is how it will be for anyone who stores up treasure for himself but is not rich toward God. (Luke 12:20–21)',
            },
            {
              id: 'barns',
              kind: 'write',
              title: 'Your barns',
              prompt: 'Are there any “bigger barns” you have been planning? What would it mean to be rich toward God instead?',
              placeholder: 'Being rich toward God would mean…',
            },
          ],
        },
        {
          title: 'A weekly moment with God',
          teaching:
            'God is faithful week after week, and He invites us to walk with Him in ordinary rhythms. Over these weeks you have brought money to Him day by day. Now you can keep doing it, simply.\n\nA weekly money moment is a few minutes with God: thank Him for what He has provided, give Him your worries, ask Him about any decisions, and remember who owns it all. No spreadsheets needed. Just honesty and prayer.\n\nToday you will choose when that moment will be, and begin a plan to give.',
          passage: {
            text: 'Give me neither poverty nor riches; feed me with the bread that is my portion. Otherwise, I may have too much and deny You, saying, ‘Who is the LORD?’ Or I may become poor and steal, profaning the name of my God.',
            reference: 'Proverbs 30:8–9',
          },
          steps: [
            {
              id: 'when',
              kind: 'write',
              title: 'Your weekly moment',
              prompt: 'When will your weekly money moment with God be? Choose a day and a place.',
              hint: 'Somewhere quiet, a time you can keep. It only needs a few minutes.',
              placeholder: 'Each week, on…',
            },
            {
              id: 'give-plan',
              kind: 'write',
              title: 'A plan to give',
              prompt: 'Ask God where He would love you to give this year: a church, a person, a cause. Write who and how, not how much.',
              hint: 'How much is between you and God. Decide it in your heart, gladly.',
              placeholder: 'This year I want to give to…',
            },
            {
              id: 'prayer',
              kind: 'read',
              title: 'A prayer for each week',
              prompt: 'You could pray this in your weekly moment.',
              body: 'Father, everything I have is Yours. Thank You for this week’s provision. I give You my worries and my decisions. Show me where to give and how to live. Keep my heart on You, my true treasure. Amen.',
            },
          ],
          action: 'Put your weekly money moment somewhere you will see it, and keep the first one this week.',
        },
        {
          title: 'One change',
          teaching:
            'God is not in a hurry with you. He does not need you to fix everything at once. He is patient, and He finishes what He starts.\n\nSo as these thirty days end, choose just one change. Something small and real that will help you live as a steward this year: a habit to begin, a habit to let go, a conversation to have, a way to give.\n\nSeek first His kingdom, and trust Him with the rest.',
          passage: {
            text: 'But seek first the kingdom of God and His righteousness, and all these things will be added unto you.',
            reference: 'Matthew 6:33',
          },
          steps: [
            {
              id: 'look-back',
              kind: 'write',
              title: 'Looking back',
              prompt: 'What has God shown you about Himself and about money over these thirty days?',
              placeholder: 'I have seen that…',
            },
            {
              id: 'one-change',
              kind: 'write',
              title: 'One change',
              prompt: 'What is the one change you want to make this year, with God’s help?',
              placeholder: 'With Your help, I will…',
            },
            {
              id: 'commit',
              kind: 'read',
              title: 'Commit it to Him',
              prompt: 'Pray this slowly.',
              body: 'Lord, everything is Yours. You are enough. You gave Your Son for me. You are my treasure. I give You this year, my work and rest, my money and my heart. Help me to be faithful with what You have entrusted to me. Amen.',
            },
          ],
          action: 'Tell one person about the change you have chosen.',
        },
      ],
    },
  ],
};
