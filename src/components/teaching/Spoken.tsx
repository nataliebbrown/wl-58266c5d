import { createContext, useContext, useEffect, useRef } from 'react';
import { splitSentences } from '@/lib/teaching/spokenTiming';

/** What Sophia is saying right now: the paragraph (as recorded) and the sentence in it */
export const SpokenContext = createContext<{ para: string; sentence: number } | null>(null);

export const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

/**
 * Text that lights up sentence by sentence as Sophia reads it. `para` is the paragraph as recorded,
 * when it's more than this text (a thread row is read as "Name. Note"); `offset` is where this text
 * starts in it, in sentences.
 */
export function Spoken({ text, para, offset = 0 }: { text: string; para?: string; offset?: number }) {
  const now = useContext(SpokenContext);
  const ref = useRef<HTMLSpanElement>(null);
  const live = !!now && norm(now.para) === norm(para ?? text);
  // sentence -1: the whole paragraph (she's teaching from it, not reading it word for word)
  const whole = live && now!.sentence === -1;
  const sentences = live && !whole ? splitSentences(text) : [];
  const at = live && !whole ? now!.sentence - offset : -1;
  const on = whole || (at >= 0 && at < sentences.length);

  // Keep the sentence being read in view
  useEffect(() => {
    if (!on) return;
    const el = ref.current?.querySelector<HTMLElement>('[data-spoken="1"]');
    const box = el?.closest('.home-scroll');
    if (!el || !box) return;
    const r = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (r.top < b.top + 40 || r.bottom > b.bottom - 40) el.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [on, at]);

  if (!live) return <>{text}</>;
  if (whole)
    return (
      <span ref={ref}>
        <span data-spoken="1" className="wl-spoken wl-spoken-on wl-spoken-para rounded-[4px] [box-decoration-break:clone]">
          {text}
        </span>
      </span>
    );
  return (
    <span ref={ref}>
      {sentences.map((s, i) => (
        <span key={i}>
          {i > 0 && ' '}
          <span data-spoken={i === at ? '1' : undefined} className={`wl-spoken rounded-[4px] [box-decoration-break:clone] ${i === at ? 'wl-spoken-on' : ''}`}>
            {s}
          </span>
        </span>
      ))}
    </span>
  );
}
