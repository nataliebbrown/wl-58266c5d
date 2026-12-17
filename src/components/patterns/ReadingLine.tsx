import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { bookFromStep } from '@/lib/originalLanguage';
import { getArcs, type ArcData } from '@/lib/patterns/data';
import { chapterKey, readChapters } from '@/lib/patterns/personal';

const W = 1000;
const H = 150;
const BASE = 136;

/**
 * Your reading across the whole Bible: every chapter you've read lights up on the line, and the
 * connections between chapters you've read light up above it. (Reading plan page.)
 */
export function ReadingLine({ onExplore }: { onExplore: () => void }) {
  const [data, setData] = useState<ArcData | null>(null);
  const read = useMemo(() => readChapters(), []);
  useEffect(() => {
    getArcs().then(setData);
  }, []);

  const geo = useMemo(() => {
    if (!data) return null;
    const n = data.chapters.length;
    const x = (i: number) => (i / (n - 1)) * W;
    const isRead = data.chapters.map(([b, c]) => read.has(chapterKey(bookFromStep(data.books[b]) ?? '', c)));
    const lit = data.links
      .filter(([a, b]) => isRead[a] && isRead[b] && a !== b)
      .map(([a, b]) => {
        const x1 = x(Math.min(a, b));
        const x2 = x(Math.max(a, b));
        const rx = (x2 - x1) / 2;
        return `M${x1.toFixed(1)} ${BASE}A${rx.toFixed(1)} ${Math.min(BASE - 6, rx * 0.55).toFixed(1)} 0 0 1 ${x2.toFixed(1)} ${BASE}`;
      });
    return { x, isRead, lit, count: isRead.filter(Boolean).length, nt: x(data.chapters.findIndex(([b]) => data.books[b] === 'Mat')) };
  }, [data, read]);

  if (!geo || !geo.count) return null;
  return (
    <section className="mb-10 rounded-3xl border border-border/40 bg-foreground/[0.025] px-6 py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[11px] uppercase tracking-[0.2em] text-foreground/45">Your reading, across the whole Bible</p>
        <p className="text-xs text-foreground/50">
          {geo.count.toLocaleString()} of 1,189 chapters · {geo.lit.length} connection{geo.lit.length === 1 ? '' : 's'} lit
        </p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 h-auto w-full" style={{ transform: 'translateZ(0)' }} aria-hidden>
        <g fill="none" className="stroke-amber-200" strokeWidth={0.9} strokeOpacity={0.55}>
          {geo.lit.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <line x1={0} x2={geo.nt - 2} y1={BASE + 6} y2={BASE + 6} className="stroke-foreground/20" strokeWidth={6} strokeLinecap="round" />
        <line x1={geo.nt + 2} x2={W} y1={BASE + 6} y2={BASE + 6} className="stroke-foreground/30" strokeWidth={6} strokeLinecap="round" />
        {geo.isRead.map((r, i) => (r ? <rect key={i} x={geo.x(i) - 0.7} y={BASE + 2} width={2} height={8} rx={1} className="fill-amber-300" /> : null))}
      </svg>
      <div className="relative mt-1 h-4 text-[10px] uppercase tracking-[0.14em] text-foreground/40">
        <span className="absolute left-0">Genesis</span>
        <span className="absolute right-0">Revelation</span>
      </div>
      <button type="button" onClick={onExplore} className="mt-4 inline-flex items-center gap-1.5 text-sm text-foreground/60 transition-colors hover:text-foreground">
        {geo.lit.length ? 'See how what you’ve read connects' : 'See how the whole Bible connects'} <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </section>
  );
}
