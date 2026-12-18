// Persona-aware tour content for the dashboard welcome tour

// ============ Welcome Greeting (Step -1) ============

interface GreetingContent {
  intro: string;
  tourPrompt: string;
}

export const TOUR_GREETINGS: Record<string, GreetingContent> = {
  new_to_faith: {
    intro: "I'm your spiritual assistant — here to help you get to know God through the Bible, understand faith, and grow at your own pace. I can answer your questions, walk you through Scripture, and offer encouragement whenever you need it. There's no wrong place to start.",
    tourPrompt: "I can give you a quick tour of everything, or you can jump in and explore on your own. What would you prefer?",
  },
  believer_going_deeper: {
    intro: "I'm your spiritual assistant — here to help you study Scripture more deeply, trace themes across the Bible, and grow in ways that matter. I can walk through passages with you, connect ideas across books, and help you see who God is in every passage — and how to respond to Him.",
    tourPrompt: "I can show you around so you know where everything is, or you can start exploring right away. What sounds good?",
  },
  pastor_leader: {
    intro: "I'm your spiritual assistant — here to support both your personal growth and your ministry. I can help you prepare teachings, work through difficult passages, explore leadership themes in Scripture, and make sure you're caring for your own soul along the way.",
    tourPrompt: "I'd love to give you a quick tour, or you're welcome to dive right in. How would you like to start?",
  },
  seminary_student: {
    intro: "I'm your spiritual assistant — here to bring academic rigor and devotional depth together. I can help with exegesis, trace theological themes across Scripture, provide historical context, and ensure your studies nourish your spirit as much as your mind.",
    tourPrompt: "I can walk you through what's here, or you can start exploring on your own. Which do you prefer?",
  },
  exploring_faith: {
    intro: "I'm your spiritual assistant — here to create a safe space for honest questions and real exploration. I can help you understand what the Bible is about, talk through doubts without judgment, and share stories and ideas that might surprise you. No pressure, just conversation.",
    tourPrompt: "I can show you around first, or you can explore at your own pace. What feels right?",
  },
  default: {
    intro: "I'm your spiritual assistant — here to help you explore Scripture, answer questions, and walk alongside you wherever you are in your journey. Think of me as a companion for reflection, study, and growth.",
    tourPrompt: "I can give you a quick tour of everything, or you can jump in and start exploring. What would you like to do?",
  },
};

// ============ Tour Step Messages (one per card step) ============

interface StepMessages {
  sophia: string;
  scripture: string;
  curriculum: string;
  rhythm: string;
}

export const TOUR_STEPS: Record<string, StepMessages> = {
  new_to_faith: {
    sophia:
      "This is your conversation space with me. You can chat with me anytime — ask questions about faith, talk through something you're feeling, or just explore ideas together. Think of it like texting a friend who's always available and never judges. Every conversation helps me understand you better so I can guide you more personally.",
    scripture:
      "This is your space for each day. At the top is today's reading, with a verse about who God is. Below it you can set what you sense God is inviting you into, pick up your reading where you left off, and see the insights you've saved. There's a gentle look at your week (no streaks, just grace), and a place where what you're learning about God gathers over time.",
    curriculum:
      "This is your personal learning path — a step-by-step course I've built around your goals. Each lesson introduces a new idea, walks you through it, and helps you see God more clearly and respond to Him. It's designed to build on itself, so the further you go, the more everything starts to connect.",
    rhythm:
      "This is your rhythm: a few simple practices to make a little room for God each day, like reading, prayer, and gratitude. Tap one to start it or check it off. You can change them anytime with Edit. There are no streaks here; it's about time with Him, not keeping score.",
  },
  believer_going_deeper: {
    sophia:
      "This is your conversation space with me. You can chat with me anytime — dig into a passage, explore a theological question, or process something you've been thinking about. I remember our conversations, so over time I'll understand your journey and offer more relevant insights. Every chat deepens our work together.",
    scripture:
      "This is your daily center. Today's reading sits at the top with a verse about who God is, then your intention for this season, your place in Scripture, and your constellation of saved insights. Further down you'll find a gentle look at your week and what God has been showing you as you read, study, and pray. It all builds as you go.",
    curriculum:
      "This is your personal learning path — designed to stretch your understanding and connect ideas across Scripture. Each lesson builds on the last, taking you deeper into themes that matter for your growth. It's structured but flexible — go at your own pace, and I'll guide you through every step.",
    rhythm:
      "This is your rhythm: the practices you've chosen for meeting God each day, like Scripture, prayer, gratitude, and the evening examen. Tap one to begin or mark it done, and use Edit to shape it to your season. It's not about streaks, just steady time with Him.",
  },
  pastor_leader: {
    sophia:
      "This is your conversation space with me. Whether you're preparing a sermon, processing a pastoral situation, or just needing to be fed yourself — I'm here. You can talk through difficult passages, explore leadership themes, or simply reflect. I remember our conversations, so I can support both your ministry and your personal walk over time.",
    scripture:
      "This is your daily center, for your own soul as much as your ministry. Today's reading leads with a verse about who God is. Below it: your intention for this season, where you left off in Scripture, and the insights you've saved. Further down is a gentle look at your week and what God has been showing you, a quiet record of how He's been at work in you.",
    curriculum:
      "This is your personal learning path — practical theology, pastoral care, and spiritual depth woven together. Each lesson is designed for leaders like you, balancing the demands of ministry with the need to care for your own soul. Work through it at your own pace — I'll guide you through every step.",
    rhythm:
      "This is your rhythm, for your own walk with God, not your ministry to-do list. Choose the practices that keep you close to Him, like Scripture, prayer, examen, or rest, then start or check them off each day. Edit them as your season changes. No streaks, just faithfulness.",
  },
  seminary_student: {
    sophia:
      "This is your conversation space with me. Bring your exegetical questions, theological puzzles, or anything you're working through in your studies. I can help with original language analysis, trace themes across the canon, provide historical-critical context, or simply talk through a difficult concept. Every conversation builds on the last.",
    scripture:
      "This is your daily center. Today's reading leads with a verse about who God is, followed by your intention for this season, your current place in Scripture, and your constellation of saved insights. Further down you'll find a gentle look at your week and what God has been showing you, so your study and your devotion stay connected.",
    curriculum:
      "This is your personal learning path — rigorous content that connects academic study with spiritual formation. Each lesson is designed to challenge your thinking while nourishing your spirit. It builds progressively, so the further you go, the more your studies and your faith inform each other.",
    rhythm:
      "This is your rhythm: the daily practices that keep study and devotion together, like Scripture, prayer, and the evening examen. Start one or check it off, and use Edit to fit your season. It's deliberately free of streaks, so it stays about knowing God rather than performance.",
  },
  exploring_faith: {
    sophia:
      "This is your conversation space with me. You can ask anything here — about faith, doubt, the Bible, or life in general. There's no agenda and no pressure. I'm here to have honest conversations, share ideas that might surprise you, and let you explore at your own pace. Every chat is completely judgment-free.",
    scripture:
      "This is your everyday starting point. At the top is today's reading, with a verse about who God is. Below it you can set what you're hoping for, pick up where you left off, and see the insights you've saved along the way. There's a gentle look at your week (no pressure) and a place where what you're discovering about God gathers over time.",
    curriculum:
      "This is your personal learning path — a gentle, step-by-step journey designed for explorers like you. Each lesson opens a new window into what faith is really about, without assumptions or pressure. It builds on itself, so the more you explore, the more the pieces start to make sense.",
    rhythm:
      "This is your rhythm: a few small, simple practices for making room for God, if you'd like to try them. Tap one to start or check it off, and use Edit to choose what fits you. There's no pressure and no streaks, just an open door.",
  },
  default: {
    sophia:
      "This is your conversation space with me. You can chat with me anytime — ask questions, think through ideas, or just talk. I remember our conversations, so over time I'll understand your journey and offer more relevant guidance. Think of this as having a thoughtful companion available whenever you need one.",
    scripture:
      "This is your daily center. Today's reading sits at the top with a verse about who God is, followed by your intention for this season, your place in Scripture, and your saved insights. Further down there's a gentle look at your week and what God has been showing you as you read, study, and pray. It all builds as you go.",
    curriculum:
      "This is your personal learning path — a step-by-step course tailored to your journey. Each lesson is designed to build on the last, helping you grow in your understanding of God and respond to what you're learning. Go at your own pace — I'll guide you through every step.",
    rhythm:
      "This is your rhythm: a few practices for making room for God each day, like Scripture, prayer, and gratitude. Tap one to start it or check it off, and use Edit to choose what fits your season. There are no streaks, just steady time with Him.",
  },
};

// ============ Finale / Closing (Step 3) ============

interface FinaleContent {
  text: string;
  cta: string;
  action: 'sophia' | 'scripture' | 'curriculum';
}

export const TOUR_FINALE: Record<string, FinaleContent> = {
  new_to_faith: {
    text: "You're all set. Whenever you're ready, I'd love to start a conversation — no preparation needed.",
    cta: 'Start a conversation',
    action: 'sophia',
  },
  believer_going_deeper: {
    text: "You're all set. Ready to open Scripture and see what God has for you today?",
    cta: 'Open Scripture',
    action: 'scripture',
  },
  pastor_leader: {
    text: "You're all set. Whether you're preparing to teach or needing to be fed yourself — let's begin.",
    cta: 'Start your curriculum',
    action: 'curriculum',
  },
  seminary_student: {
    text: "You're all set. Let's open the text and begin with some exegetical depth.",
    cta: 'Open Scripture',
    action: 'scripture',
  },
  exploring_faith: {
    text: "You're all set. Whenever you're ready, I'm here to talk — about anything at all.",
    cta: 'Start a conversation',
    action: 'sophia',
  },
  default: {
    text: "You're all set. Whenever you're ready, just start exploring.",
    cta: 'Start exploring',
    action: 'sophia',
  },
};

// ============ Tour Step Order ============

export const TOUR_STEP_ORDER = ['sophia-panel', 'scripture-card', 'curriculum-card', 'rhythm-card'] as const;
/** The usual cards, plus Home's Constellation (visited only with words of its own, e.g. after a first star) */
export type TourStepId = (typeof TOUR_STEP_ORDER)[number] | 'constellation-card';

// Map step id to the key used in TOUR_STEPS
export const STEP_TO_KEY: Partial<Record<TourStepId, keyof StepMessages>> = {
  'sophia-panel': 'sophia',
  'scripture-card': 'scripture',
  'curriculum-card': 'curriculum',
  'rhythm-card': 'rhythm',
};

export function getGreeting(persona: string | null): GreetingContent {
  return TOUR_GREETINGS[persona ?? ''] ?? TOUR_GREETINGS.default;
}

export function getStepMessage(persona: string | null, stepId: TourStepId): string {
  const steps = TOUR_STEPS[persona ?? ''] ?? TOUR_STEPS.default;
  const key = STEP_TO_KEY[stepId];
  return key ? steps[key] : '';
}

export function getFinale(persona: string | null): FinaleContent {
  return TOUR_FINALE[persona ?? ''] ?? TOUR_FINALE.default;
}
