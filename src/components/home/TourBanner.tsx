import { createPortal } from 'react-dom';
import { Compass, X } from 'lucide-react';

/** Whether the tour is still on offer ('pending'), or they've taken or dismissed it ('done') */
const KEY = 'wl-tour-offer';

export function readTourOffer(): 'pending' | 'done' | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'pending' || v === 'done' ? v : null;
  } catch {
    return null;
  }
}

export function writeTourOffer(v: 'pending' | 'done') {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* then it's offered again next time */
  }
}

/**
 * The tour, offered rather than started: a floating banner just under Home's header.
 * Show me around runs it; × dismisses it for good.
 */
export function TourBanner({ top, onAccept, onDismiss }: { top: number; onAccept: () => void; onDismiss: () => void }) {
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4" style={{ top }}>
      <div
        role="region"
        aria-label="Tour of the app"
        className="pointer-events-auto flex items-center gap-3 rounded-full border border-white/20 py-2 pl-4 pr-2 font-sans text-white shadow-[0_10px_30px_rgba(0,0,0,0.25)] animate-in fade-in slide-in-from-top-2 duration-500"
        style={{ background: 'rgba(20,20,22,0.55)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' }}
      >
        <Compass className="size-4 shrink-0 text-white/80" aria-hidden />
        <span className="text-[14px]">New here? Take a quick tour of the app.</span>
        <button type="button" onClick={onAccept} className="h-8 rounded-full bg-white px-4 text-[13px] font-medium text-black transition-opacity hover:opacity-90">
          Show me around
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="No thanks, dismiss the tour"
          title="No thanks"
          className="flex size-8 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>,
    document.body
  );
}
