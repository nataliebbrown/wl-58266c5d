import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { splitSentences } from '@/lib/teaching/spokenTiming';
import { markTerms, type Term } from '@/lib/teaching/terms';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

/** Plain meanings for the terms a newcomer may not know (empty for everyone else) */
export const TermsContext = createContext<Term[]>([]);

/** A word with its plain meaning a tap away */
function TermWord({ term }: { term: Term }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className="cursor-help underline decoration-dotted decoration-foreground/40 underline-offset-[3px] hover:decoration-foreground/80" aria-label={`${term.term}: what it means`}>
          {term.term}
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" className="w-72 p-3 text-left font-sans">
        <p className="text-[13px] font-semibold text-foreground">{term.term}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-foreground/75">{term.meaning}</p>
        <p className="mt-2 text-[10px] uppercase tracking-[0.14em] text-foreground/35">In plain words · by Sophia</p>
      </PopoverContent>
    </Popover>
  );
}

/** Text with its terms explained (each once per paragraph) */
function useMarked(): (text: string, used?: Set<string>) => ReactNode {
  const terms = useContext(TermsContext);
  return (text, used = new Set()) => {
    if (!terms.length) return text;
    return markTerms(text, terms, used).map((part, i) => (typeof part === 'string' ? part : <TermWord key={i} term={part} />));
  };
}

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
  const mark = useMarked();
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

  if (!live) return <>{mark(text)}</>;
  if (whole)
    return (
      <span ref={ref}>
        <span data-spoken="1" className="wl-spoken wl-spoken-on wl-spoken-para rounded-[4px] [box-decoration-break:clone]">
          {mark(text)}
        </span>
      </span>
    );
  const used = new Set<string>();
  return (
    <span ref={ref}>
      {sentences.map((s, i) => (
        <span key={i}>
          {i > 0 && ' '}
          <span data-spoken={i === at ? '1' : undefined} className={`wl-spoken rounded-[4px] [box-decoration-break:clone] ${i === at ? 'wl-spoken-on' : ''}`}>
            {mark(s, used)}
          </span>
        </span>
      ))}
    </span>
  );
}
