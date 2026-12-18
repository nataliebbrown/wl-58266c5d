export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: Date;
  isSavedInsight?: boolean;
  /** Sophia's signature on her reply, so it can be read aloud in her voice (sophia-voice) */
  sig?: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  topic?: string;
  personaCode?: string;
  messageCount: number;
}

export interface SuggestedTopic {
  id: string;
  title: string;
  prompt: string;
  category: 'daily' | 'exploration' | 'growth' | 'study';
}

export interface UserPersona {
  spiritualBackground: string;
  learningStyle: string;
  communityPreference: string;
  currentSeason: string;
}

// Chat's starting points come from src/lib/sophia/appContext.ts (chatStarters)
