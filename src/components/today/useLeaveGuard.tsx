// ============ "Leave? What you've written won't be kept." ============
//
// For the players and check-ins where they write or choose things: closing (Escape, the X, a click
// outside) asks first if anything would be lost, with a small confirm inside the dialog. Nothing
// written: it closes straight away. Escape belongs to any dialog open above (the crisis help).

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '@/hooks/useFocusTrap';

/** A Radix dialog (the crisis help) is open: Escape is for it, not for the player beneath */
const dialogAbove = () => !!document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]');

/**
 * `dirty`: something would be lost. `leave`: what Escape does. `request(how?)` closes, asking first
 * when dirty; render `confirm`. Pass `escape: false` to leave Escape alone (while something else
 * has it, for example).
 */
export function useLeaveGuard(dirty: boolean, leave: () => void, { escape = true, dark = false }: { escape?: boolean; dark?: boolean } = {}) {
  const [asking, setAsking] = useState<null | (() => void)>(null);
  const latest = useRef({ dirty, leave, asking, escape });
  latest.current = { dirty, leave, asking, escape };

  // The question holds keyboard focus while it's open, then hands it back
  const box = useRef<HTMLDivElement>(null);
  useFocusTrap(box, !!asking);

  const request = (how: () => void = leave) => (dirty ? setAsking(() => how) : how());

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { dirty, leave, asking, escape } = latest.current;
      // (A dialog above that took this Escape marks it handled: Radix calls preventDefault)
      if (e.key !== 'Escape' || e.defaultPrevented || !escape || dialogAbove()) return;
      // Escape on the question: keep writing
      if (asking) return setAsking(null);
      if (dirty) setAsking(() => leave);
      else leave();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const confirm = asking
    ? createPortal(
        <div className={`fixed inset-0 z-[200] flex items-center justify-center bg-black/35 p-4${dark ? ' dark' : ''}`} onClick={e => e.target === e.currentTarget && setAsking(null)}>
          <div ref={box} role="alertdialog" aria-modal="true" aria-label="Leave?" className="w-full max-w-[340px] rounded-3xl border border-border/50 bg-background px-6 py-5 text-foreground font-sans shadow-2xl" data-testid="leave-confirm">
            <p className="text-[15px] font-semibold">Leave?</p>
            <p className="mt-1 text-sm leading-relaxed text-foreground/65">What you’ve written won’t be kept.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" autoFocus onClick={() => setAsking(null)} className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90">
                Keep writing
              </button>
              <button
                type="button"
                onClick={() => {
                  const go = asking;
                  setAsking(null);
                  go();
                }}
                className="rounded-full border border-foreground/20 px-4 py-2 text-sm text-foreground/80 hover:bg-foreground/[0.05]"
              >
                Leave
              </button>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return { request, confirm, asking: !!asking };
}
