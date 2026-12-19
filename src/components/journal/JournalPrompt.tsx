// ============ Today's prompt, in the Journal ============
//
// The same prompt Home's journal card shows today (and "Another prompt" moves both on).

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { nextPrompt, todaysPrompt } from '@/lib/journal/prompts';
import { getIntention } from '@/lib/today/practices';

export function JournalPrompt({ onWrite, className = '' }: { onWrite: (prompt: string) => void; className?: string }) {
  const [, setTick] = useState(0);
  const prompt = todaysPrompt(getIntention()?.text);
  return (
    <div className={`flex items-start gap-3 rounded-2xl border border-foreground/10 bg-foreground/[0.03] px-4 py-3 text-left ${className}`}>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/50">Today’s prompt</p>
        <p className="mt-1 font-playfair text-[16px] italic leading-snug text-foreground/90">{prompt}</p>
        <button type="button" onClick={() => onWrite(prompt)} className="mt-2 text-[13px] font-medium text-[#3977C4] hover:underline dark:text-[#79A4D8]">
          Write about this →
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          nextPrompt();
          setTick(t => t + 1);
        }}
        aria-label="Another prompt"
        title="Another prompt"
        className="shrink-0 rounded-full p-1.5 text-foreground/50 transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
      >
        <RefreshCw className="size-4" />
      </button>
    </div>
  );
}
