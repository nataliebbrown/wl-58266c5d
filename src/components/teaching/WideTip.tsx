// ============ "We made room" tip ============
//
// The first time Behind the Text opens, the book list folds away and Sophia's pane
// slides to its widest. This says why, and shows where to drag to change it:
// a note beside the pane's edge with a pointer gently sliding along it.

import { MousePointer2, X } from 'lucide-react';

export function WideTip({ onDone }: { onDone: () => void }) {
  return (
    <>
      {/* The pointer, sliding left and back on the pane's edge */}
      <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 translate-y-6">
        <MousePointer2 className="size-5 animate-[wl-drag-hint_2.2s_ease-in-out_infinite] fill-white text-black drop-shadow-md" />
      </span>
      <div
        role="status"
        // Clicks here aren't a drag
        onPointerDown={e => e.stopPropagation()}
        className="absolute right-full top-1/2 z-30 mr-3 w-[280px] -translate-y-1/2 animate-in fade-in slide-in-from-right-2 rounded-2xl border border-foreground/15 bg-background/95 px-4 py-3.5 text-left shadow-2xl backdrop-blur-md"
      >
        <div className="flex items-start justify-between gap-2">
          <p className="text-[13px] font-semibold text-foreground">More room to study with Sophia</p>
          <button type="button" onClick={onDone} aria-label="Dismiss" className="-mr-1 -mt-0.5 rounded-full p-1 text-foreground/45 hover:text-foreground">
            <X className="size-3.5" />
          </button>
        </div>
        <p className="mt-1 text-[13px] leading-relaxed text-foreground/70">
          We folded the book list away and widened Sophia’s pane, so there’s space for the text and the teaching side by side. Change it any time: drag this edge left or right.
        </p>
        <button type="button" onClick={onDone} className="mt-2.5 h-8 rounded-full bg-foreground px-3.5 text-[12px] font-medium text-background">
          Got it
        </button>
      </div>
    </>
  );
}
