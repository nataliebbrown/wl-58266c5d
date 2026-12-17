import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { BibleReference } from '@/lib/bibleApi';
import { bookFromStep } from '@/lib/originalLanguage';
import { dailyLink, getArcs, versePairs, type VersePair } from '@/lib/patterns/data';
import { PairVerse } from './ArcWeb';

/** One connection a day between the Testaments, read in half a minute: two verses side by side */
export function TodaysConnection({ onOpen, onSeeAll }: { onOpen: (ref: BibleReference) => void; onSeeAll: () => void }) {
  const [pair, setPair] = useState<VersePair | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    getArcs().then(async data => {
      const link = data && dailyLink(data);
      if (!data || !link) return live && setPair(null);
      const at = (i: number) => ({ book: bookFromStep(data.books[data.chapters[i][0]]) ?? '', chapter: data.chapters[i][1] });
      const [p] = await versePairs(at(link.a), at(link.b), 1);
      if (live) setPair(p ?? null);
    });
    return () => {
      live = false;
    };
  }, []);

  if (pair === null) return null;
  return (
    <section className="mt-10 rounded-3xl border border-border/30 bg-foreground/[0.025] px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/45">Today’s connection</p>
        {pair && <p className="text-xs text-foreground/40">One of the links readers make most often between the Testaments</p>}
      </div>
      {pair === undefined ? (
        <div className="mt-4 h-24 animate-pulse rounded-2xl bg-foreground/[0.04]" />
      ) : (
        <>
          <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:gap-8">
            <PairVerse refTo={pair.a} label={pair.aLabel} onOpen={onOpen} />
            <span className="hidden self-center text-foreground/30 sm:block" aria-hidden>
              ↔
            </span>
            <PairVerse refTo={pair.b} label={pair.bLabel} onOpen={onOpen} />
          </div>
          <button type="button" onClick={onSeeAll} className="mt-5 inline-flex items-center gap-1.5 text-sm text-foreground/60 transition-colors hover:text-foreground">
            See every connection <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </>
      )}
    </section>
  );
}
