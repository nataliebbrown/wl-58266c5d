// ============ Asked once: may Sophia see what they're doing? ============
//
// The first time they talk with Sophia (anywhere: Chat, Talk with Sophia, Home, a lesson or the Bible),
// a short card asks. Until they answer, nothing from the app is sent with their messages (see
// appContextNotes and toneNotes). Their answer is kept, and can be changed in Settings.

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { APP_AWARE_EVENT, appAwareAnswer, setAppAware } from '@/lib/sophia/awareness';

/** Whether they still need to be asked (follows an answer given anywhere in the app) */
export function useAppAwareUnanswered(): boolean {
  const [unanswered, setUnanswered] = useState(() => appAwareAnswer() === null);
  useEffect(() => {
    const update = () => setUnanswered(appAwareAnswer() === null);
    window.addEventListener(APP_AWARE_EVENT, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(APP_AWARE_EVENT, update);
      window.removeEventListener('storage', update);
    };
  }, []);
  return unanswered;
}

export const APP_AWARE_WHAT =
  'Today’s reading, your lessons and studies, your intention, your practices, your check-ins, and your church and small group, so it can help without asking.';

interface AppAwareAskProps {
  /** On a dark background (Talk with Sophia, the voice overlay) */
  onDark?: boolean;
  /** A smaller version for narrow side panels */
  compact?: boolean;
  className?: string;
}

/** The card itself: shows only until they answer */
export function AppAwareAsk({ onDark, compact, className }: AppAwareAskProps) {
  const unanswered = useAppAwareUnanswered();
  if (!unanswered) return null;
  return (
    <div
      role="region"
      aria-label="Let Sophia see what you’re doing?"
      className={cn(
        'rounded-2xl border text-left',
        compact ? 'px-3 py-2.5' : 'px-4 py-3',
        onDark ? 'border-white/15 bg-white/[0.07] text-white' : 'border-foreground/10 bg-white/70 text-foreground dark:border-white/10 dark:bg-white/[0.06]',
        className,
      )}
      data-testid="app-aware-ask"
    >
      <p className={cn('font-medium', compact ? 'text-[13px]' : 'text-sm')}>Let Sophia see what you’re doing?</p>
      <p className={cn('mt-1 leading-relaxed', compact ? 'text-[12px]' : 'text-[13px]', onDark ? 'text-white/70' : 'text-foreground/65')}>
        It would see {APP_AWARE_WHAT.charAt(0).toLowerCase() + APP_AWARE_WHAT.slice(1)} Your journal stays private unless you also let it notice what you write. You can change this anytime in Settings.
      </p>
      <div className="mt-2.5 flex gap-2">
        <button
          type="button"
          onClick={() => setAppAware(true)}
          className={cn(
            'rounded-full px-3.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-90',
            onDark ? 'bg-white text-black' : 'bg-foreground text-background',
          )}
        >
          Yes
        </button>
        <button
          type="button"
          onClick={() => setAppAware(false)}
          className={cn(
            'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
            onDark ? 'border-white/20 text-white/80 hover:text-white' : 'border-foreground/15 text-foreground/70 hover:text-foreground',
          )}
        >
          Not now
        </button>
      </div>
    </div>
  );
}
