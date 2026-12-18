// ============ A gentle card under private writing ============
//
// In the Journal, check-in notes, lesson exercises and practices, someone may write that they're
// in danger. Their writing isn't interrupted or sent anywhere: a calm card appears under it with
// where to get help. It's checked on this device, a moment after they stop typing.

import { useEffect, useState } from 'react';
import { HeartHandshake, X } from 'lucide-react';
import { detectCrisis, needsHelp, type CrisisResult } from '@/lib/crisisDetection';
import { CrisisResources, NearToTheBrokenhearted } from './CrisisResources';

/** What they've written, checked a moment after they pause */
export function useCrisisWatch(text: string, delay = 900): CrisisResult | null {
  const [result, setResult] = useState<CrisisResult | null>(null);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const r = detectCrisis(text || '');
      setResult(needsHelp(r) ? r : null);
    }, delay);
    return () => window.clearTimeout(t);
  }, [text, delay]);
  return result;
}

/** dark: on a dark or photo background (Home, full-screen practices), so it reads clearly */
export function CrisisCard({ text, className = '', dark = false }: { text: string; className?: string; dark?: boolean }) {
  const result = useCrisisWatch(text);
  // "Not now" hides it until something new and serious is written
  const [hidden, setHidden] = useState<string | null>(null);
  if (!result || hidden === result.matchedPhrase) return null;
  return (
    <div role="status" className={`mt-3 rounded-2xl border p-4 text-left text-foreground ${dark ? 'dark border-white/15 bg-[#15121d]/90' : 'border-foreground/12 bg-foreground/[0.03]'} ${className}`} data-testid="crisis-card">
      <div className="flex items-start gap-3">
        <HeartHandshake className="mt-0.5 size-5 shrink-0 text-foreground/70" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium leading-snug">
            {result.level === 'high' ? 'It sounds like you’re in a lot of pain right now.' : result.abuse ? 'No one deserves to be hurt.' : 'It sounds like you’re carrying something heavy.'} You don’t have to carry it alone.
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-foreground/60">What you’ve written stays here, on this device. If you can, reach out to someone now:</p>
        </div>
        <button type="button" onClick={() => setHidden(result.matchedPhrase ?? '')} aria-label="Not now" className="shrink-0 rounded-full p-1 text-foreground/45 hover:bg-foreground/[0.06] hover:text-foreground">
          <X className="size-4" />
        </button>
      </div>
      <div className="mt-3">
        <CrisisResources abuse={result.abuse} compact />
      </div>
      <div className="mt-3">
        <NearToTheBrokenhearted />
      </div>
    </div>
  );
}
