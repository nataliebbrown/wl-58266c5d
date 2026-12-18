// ============ Living whole: church ============
//
// DRAFT: hand-written, for review (docs/wholeness-review.md). Scripture is the Berean Standard Bible,
// quoted word for word.
//
// Three guided practices for finding and belonging to a local church. The app supports the church;
// it never replaces it. Each ends with the "reveals-god" step: back to God.

import type { GuidedPractice, GuidedStep } from '@/lib/today/guided';

const backToGod = (prompt: string): GuidedStep => ({
  id: 'reveals-god',
  kind: 'reveals-god',
  title: 'Back to God',
  prompt,
  hint: 'However small. You can add it to your Portraits of God.',
  placeholder: 'God is…',
});

const HEBREWS_10_24_25 = {
  text: 'And let us consider how to spur one another on to love and good deeds. Let us not neglect meeting together, as some have made a habit, but let us encourage one another, and all the more as you see the Day approaching.',
  reference: 'Hebrews 10:24–25',
};

export const CHURCH_GUIDES: GuidedPractice[] = [
  {
    id: 'finding-church',
    name: 'Finding a church',
    intro:
      'God never meant you to follow Jesus alone. “Now you are the body of Christ, and each of you is a member of it” (1 Corinthians 12:27). This app can help you pray and read and reflect, but it can’t baptize you, share the Lord’s Supper with you, sit with you in the hospital, or know you by name. A local church can. This practice will help you think about what to look for and take a first step. About 10 minutes.',
    activity: 'practice',
    closing:
      '“Let us not neglect meeting together, as some have made a habit, but let us encourage one another.” Hebrews 10:25. No church is perfect, and yours won’t be either. Go anyway. God meets His people there.',
    steps: [
      {
        id: 'look-for',
        kind: 'read',
        title: 'What to look for',
        prompt: 'The first church in Jerusalem gives us a simple picture.',
        verse: {
          text: 'They devoted themselves to the apostles’ teaching and to the fellowship, to the breaking of bread and to prayer.',
          reference: 'Acts 2:42',
        },
        body: 'Look for a church where:\n\n**Scripture is taught faithfully.** The Bible is opened, read, and explained, and the preaching takes it seriously as God’s word.\n\n**Jesus is at the center.** Not a personality, a program, or a cause, but Christ crucified and risen, the good news of grace.\n\n**People pray.** Together, out loud or in silence, for one another and for the world.\n\n**People are cared for.** The lonely are noticed, the needy are helped, newcomers are welcomed, and people know each other.\n\n**The sacraments are honored.** Baptism and the Lord’s Supper (Communion) are practiced. Churches differ in how they understand and celebrate these, and that is a conversation worth having, but they should be there.\n\nYou are not looking for perfection. Every church is made of forgiven sinners, and you will be one more. Music style, building, size and age matter far less than these things. Ask God to lead you to a family, not a show.',
      },
      {
        id: 'questions',
        kind: 'read',
        title: 'Questions to ask on a visit',
        prompt: 'Keep a few of these in mind when you visit. You might ask a pastor or a member over coffee.',
        body: 'What do you believe about the Bible, and about Jesus?\n\nWhat does the preaching usually look like? Do you work through books of the Bible?\n\nHow do people get to know each other here? Are there small groups or a way to be known?\n\nHow does the church care for people who are struggling?\n\nHow do you practice baptism and Communion?\n\nWho leads the church, and who are the leaders accountable to?\n\nHow could someone new start to serve?',
      },
      {
        id: 'nearby',
        kind: 'write',
        title: 'Churches near you',
        prompt: 'Which churches near you could you visit?',
        hint: 'Ask a Christian friend for suggestions, or look up churches nearby and read what they say about what they believe. Pick one or two to start.',
        placeholder: 'I could visit…',
      },
      {
        id: 'prayer',
        kind: 'read',
        title: 'Pray',
        prompt: 'Pray this slowly, in your own words if you like.',
        body: 'Lord Jesus, You love Your church and gave Yourself for her. Lead me to a family of Your people where I can hear Your word, pray, share the bread and the cup, and love and be loved. Give me courage to walk in the door, patience with imperfect people, and humility to be one of them. Help me not just to find a church, but to belong to one. Amen.',
      },
      backToGod('What does it show you about God that He gathers His people together, rather than leaving us to follow Him alone?'),
    ],
  },
  {
    id: 'church-visit',
    name: 'After a church visit',
    intro:
      'You have visited a church. Take a few minutes, while it is fresh, to reflect before God on what you saw and heard. One visit rarely tells you everything, so be gentle in your judgment, both of the church and of yourself. About 8 minutes.',
    activity: 'practice',
    closing:
      'Thank God for His people in that place, whatever you decide. If it seems right, go back. Belonging takes more than one Sunday.',
    steps: [
      {
        id: 'heard',
        kind: 'write',
        title: 'What you heard about God',
        prompt: 'What did you hear about God today, in the songs, the prayers, the readings, or the sermon?',
        placeholder: 'I heard that God…',
        verse: {
          text: 'They devoted themselves to the apostles’ teaching and to the fellowship, to the breaking of bread and to prayer.',
          reference: 'Acts 2:42',
        },
      },
      {
        id: 'jesus',
        kind: 'write',
        title: 'Was Jesus central?',
        prompt: 'Did Jesus seem central? Was the Bible opened and taken seriously?',
        placeholder: 'I noticed…',
      },
      {
        id: 'welcome',
        kind: 'write',
        title: 'The welcome',
        prompt: 'Were you welcomed? How did the people seem to treat one another?',
        hint: 'Remember it can take time to connect, and newcomers sometimes need to say hello first.',
        placeholder: 'People…',
      },
      {
        id: 'next',
        kind: 'write',
        title: 'What next',
        prompt: 'What is your next step: go back, try a small group, talk to the pastor, or visit somewhere else?',
        placeholder: 'Next I will…',
        verse: HEBREWS_10_24_25,
      },
      backToGod('What did this visit show you about God, or about the way He loves His people?'),
    ],
  },
  {
    id: 'after-sunday',
    name: 'After Sunday',
    intro:
      'A short reflection after a church service, to help what you heard take root. Write down what you heard about God, the passage, and one thing to live out this week. It is saved as your sermon notes. About 6 minutes.',
    activity: 'practice',
    closing:
      '“Be doers of the word, and not hearers only.” James 1:22. Carry this one thing into your week, and thank God for the people you worshiped with.',
    steps: [
      {
        id: 'passage',
        kind: 'write',
        title: 'The passage',
        prompt: 'What passage was read or preached on? Note the reference and anything that stood out.',
        placeholder: 'The passage was…',
      },
      {
        id: 'heard',
        kind: 'write',
        title: 'What you heard about God',
        prompt: 'What did you hear about God today?',
        hint: 'Who He is, what He has done, what He promises.',
        placeholder: 'I heard that God…',
      },
      {
        id: 'live-out',
        kind: 'write',
        title: 'One thing to live out',
        prompt: 'What is one thing to live out this week?',
        hint: 'Keep it small and concrete. Who could you encourage with it?',
        placeholder: 'This week I will…',
        verse: HEBREWS_10_24_25,
      },
      backToGod('What did today show you about God?'),
    ],
  },
];
