import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Loader2, X } from 'lucide-react';
import type { BibleReference } from '@/lib/bibleApi';
import { bookFromStep } from '@/lib/originalLanguage';
import { getArcs, getConnections, type ArcData } from '@/lib/patterns/data';
import { chapterKey, readChapters } from '@/lib/patterns/personal';
import { useVerseText } from './ThreadJourney';

const W = 1000;
const H = 300;
const BASE = 280;

const short = (b: string) => (b === 'Psalms' ? 'Psalm' : b);

interface Pair {
  a: BibleReference;
  b: BibleReference;
  aLabel: string;
  bLabel: string;
  votes: number;
}

/** One verse of a pair, with its text */
function PairVerse({ refTo, label, onOpen }: { refTo: BibleReference; label: string; onOpen: (ref: BibleReference) => void }) {
  const text = useVerseText(refTo, refTo.endVerse);
  return (
    <div className="min-w-0 flex-1">
      <button type="button" onClick={() => onOpen(refTo)} className="text-sm font-medium text-foreground/85 hover:underline">
        {label}
      </button>
      <p className="mt-1 font-scripture text-[15px] leading-relaxed text-foreground/75">
        {text === undefined ? <span className="block h-10 animate-pulse rounded bg-foreground/[0.06]" /> : text}
      </p>
    </div>
  );
}

/** Why two chapters are joined: the verse pairs readers link between them */
function WhyConnected({ a, b, onOpen, onClose }: { a: { book: string; chapter: number }; b: { book: string; chapter: number }; onOpen: (ref: BibleReference) => void; onClose: () => void }) {
  const [pairs, setPairs] = useState<Pair[] | null>(null);
  useEffect(() => {
    let live = true;
    setPairs(null);
    Promise.all([getConnections(a.book, a.chapter), getConnections(b.book, b.chapter)]).then(([fromA, fromB]) => {
      if (!live) return;
      const out: Pair[] = [];
      for (const c of fromA)
        if (c.ref.book === b.book && c.ref.chapter === b.chapter) out.push({ a: { book: a.book, chapter: a.chapter, verse: c.fromVerse }, b: c.ref, aLabel: `${short(a.book)} ${a.chapter}:${c.fromVerse}`, bLabel: c.label, votes: c.votes });
      for (const c of fromB)
        if (c.ref.book === a.book && c.ref.chapter === a.chapter) out.push({ a: c.ref, b: { book: b.book, chapter: b.chapter, verse: c.fromVerse }, aLabel: c.label, bLabel: `${short(b.book)} ${b.chapter}:${c.fromVerse}`, votes: c.votes });
      // The same pair can be listed from both sides
      const seen = new Set<string>();
      setPairs(out.sort((x, y) => y.votes - x.votes).filter(p => (seen.has(p.aLabel + p.bLabel) ? false : (seen.add(p.aLabel + p.bLabel), true))).slice(0, 3));
    });
    return () => {
      live = false;
    };
  }, [a.book, a.chapter, b.book, b.chapter]);

  return (
    <section className="mt-4 rounded-3xl border border-border/30 bg-foreground/[0.025] px-5 py-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-foreground/45">Why these connect</p>
          <h4 className="mt-1 font-serif text-2xl text-foreground/90">
            {short(a.book)} {a.chapter} <span className="text-foreground/40">↔</span> {short(b.book)} {b.chapter}
          </h4>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="flex size-8 items-center justify-center rounded-full text-foreground/50 hover:bg-foreground/[0.06] hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>
      {pairs === null ? (
        <Loader2 className="mt-4 h-5 w-5 animate-spin text-foreground/40" />
      ) : pairs.length ? (
        <ul className="mt-4 space-y-5">
          {pairs.map(p => (
            <li key={p.aLabel + p.bLabel} className="flex flex-col gap-4 border-t border-border/20 pt-4 first:border-0 first:pt-0 sm:flex-row sm:gap-6">
              <PairVerse refTo={p.a} label={p.aLabel} onOpen={onOpen} />
              <PairVerse refTo={p.b} label={p.bLabel} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-foreground/60">Readers link these chapters through many verses, without one pair standing out. Open either chapter to read them side by side.</p>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        {[a, b].map(c => (
          <button key={c.book + c.chapter} type="button" onClick={() => onOpen({ book: c.book, chapter: c.chapter })} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border/60 px-4 text-sm text-foreground/75 transition-colors hover:bg-foreground/[0.05]">
            Read {short(c.book)} {c.chapter} <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * Every chapter of the Bible along a line, with arcs joining chapters that are strongly
 * cross-referenced. Chapters you've read glow; hover an arc to see what it joins, tap it to
 * see why; tap a book to light up its connections.
 */
export function ArcWeb({ onOpen }: { onOpen: (ref: BibleReference) => void }) {
  const [data, setData] = useState<ArcData | null | undefined>(undefined);
  const [book, setBook] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [hoverArc, setHoverArc] = useState<{ i: number; x: number; y: number } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [showRead, setShowRead] = useState(true);
  const svgRef = useRef<SVGSVGElement>(null);
  const read = useMemo(() => readChapters(), []);

  useEffect(() => {
    getArcs().then(setData);
  }, []);

  const geo = useMemo(() => {
    if (!data) return null;
    const n = data.chapters.length;
    const x = (i: number) => (i / (n - 1)) * W;
    const spans = data.books.map(() => ({ start: Infinity, end: -Infinity }));
    data.chapters.forEach(([b], i) => {
      spans[b].start = Math.min(spans[b].start, i);
      spans[b].end = Math.max(spans[b].end, i);
    });
    const maxW = Math.max(...data.links.map(l => l[2]));
    const paths = data.links.map(([a, b, w]) => {
      const x1 = x(Math.min(a, b));
      const x2 = x(Math.max(a, b));
      const rx = (x2 - x1) / 2;
      const ry = Math.min(BASE - 6, rx * 0.55);
      return { d: `M${x1.toFixed(1)} ${BASE}A${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${x2.toFixed(1)} ${BASE}`, a, b, w: w / maxW, x1, x2, rx, ry };
    });
    const name = (ci: number) => bookFromStep(data.books[data.chapters[ci][0]]) ?? data.books[data.chapters[ci][0]];
    const readIdx = data.chapters.map((_, i) => read.has(chapterKey(name(i), data.chapters[i][1])));
    return { x, spans, paths, name, readIdx, readCount: readIdx.filter(Boolean).length };
  }, [data, read]);

  if (data === undefined) return <Loader2 className="w-5 h-5 animate-spin text-foreground/40" />;
  if (!data || !geo) return <p className="text-sm text-foreground/50">Couldn&rsquo;t load the connections.</p>;

  const active = hover ?? book;
  const bookOf = (ci: number) => data.chapters[ci][0];
  const touches = (p: { a: number; b: number }) => active !== null && (bookOf(p.a) === active || bookOf(p.b) === active);
  const lit = (p: { a: number; b: number }) => showRead && geo.readIdx[p.a] && geo.readIdx[p.b];
  const chName = (ci: number) => `${short(geo.name(ci))} ${data.chapters[ci][1]}`;

  // The arc nearest the pointer (arcs are half-ellipses on the line, so this is quick to work out)
  const findArc = (e: React.MouseEvent) => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return null;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    if (pt.y > BASE - 2) return null;
    let best = -1;
    let bestD = 5;
    geo.paths.forEach((p, i) => {
      if (pt.x < p.x1 - 1 || pt.x > p.x2 + 1 || p.rx < 0.5) return;
      const t = (pt.x - (p.x1 + p.rx)) / p.rx;
      const y = BASE - p.ry * Math.sqrt(Math.max(0, 1 - t * t));
      const d = Math.abs(pt.y - y) - p.w * 1.5;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best >= 0 ? { i: best, x: (pt.x / W) * 100, y: (pt.y / H) * 100 } : null;
  };

  const topLinks =
    book === null
      ? []
      : geo.paths
          .filter(touches)
          .sort((p, q) => q.w - p.w)
          .slice(0, 12)
          .map(p => {
            const [from, to] = bookOf(p.a) === book ? [p.a, p.b] : [p.b, p.a];
            return { from, to };
          });
  const pickedPath = picked !== null ? geo.paths[picked] : null;
  const hp = hoverArc ? geo.paths[hoverArc.i] : null;
  const ref = (ci: number): BibleReference => ({ book: geo.name(ci), chapter: data.chapters[ci][1] });

  return (
    <div>
      {geo.readCount > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-foreground/60">
          <span>
            <span className="mr-1.5 inline-block size-2 rounded-full bg-amber-300/90 align-middle shadow-[0_0_8px_rgba(252,211,77,0.8)]" />
            {geo.readCount} chapter{geo.readCount === 1 ? '' : 's'} you&rsquo;ve read glow on the line.
          </span>
          <button type="button" onClick={() => setShowRead(s => !s)} className="text-xs text-foreground/50 hover:text-foreground">
            {showRead ? 'Hide' : 'Show'} what I&rsquo;ve read
          </button>
        </div>
      )}
      <div className="module-wash rounded-2xl border border-border/30 bg-card/40 p-3 sm:p-4 overflow-x-auto">
        <div className="relative min-w-[640px]">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto"
            role="img"
            aria-label="Arc diagram of cross-references between chapters of the Bible"
            onMouseMove={e => setHoverArc(findArc(e))}
            onMouseLeave={() => setHoverArc(null)}
            onClick={e => {
              const f = findArc(e);
              if (f) setPicked(f.i);
            }}
            style={{ cursor: hoverArc ? 'pointer' : undefined }}
          >
            <g fill="none" className="stroke-foreground">
              {geo.paths.map((p, i) => {
                const on = touches(p);
                const glow = lit(p);
                return (
                  <path
                    key={i}
                    d={p.d}
                    strokeWidth={on ? 0.9 : glow ? 0.8 : 0.5}
                    strokeOpacity={active === null ? (glow ? 0.35 + p.w * 0.4 : 0.05 + p.w * 0.25) : on ? 0.25 + p.w * 0.6 : 0.02}
                    className={glow && active === null ? 'stroke-amber-200' : undefined}
                  />
                );
              })}
            </g>
            {/* The arc under the pointer, and the one picked */}
            {pickedPath && <path d={pickedPath.d} fill="none" className="stroke-foreground" strokeWidth={2.2} />}
            {hp && <path d={hp.d} fill="none" className="stroke-foreground" strokeWidth={1.8} pointerEvents="none" />}
            {data.books.map((code, b) => {
              const s = geo.spans[b];
              const x1 = geo.x(s.start);
              const x2 = geo.x(s.end) + 0.8;
              const sel = active === b;
              return (
                <g key={code} onMouseEnter={() => setHover(b)} onMouseLeave={() => setHover(null)} onClick={() => setBook(book === b ? null : b)} className="cursor-pointer">
                  <title>{bookFromStep(code)}</title>
                  <rect x={x1} y={BASE + 2} width={Math.max(1.5, x2 - x1 - 0.8)} height={10} rx={1.5} className={sel ? 'fill-foreground' : b % 2 ? 'fill-foreground/25' : 'fill-foreground/40'} />
                  <rect x={x1} y={BASE - 4} width={Math.max(4, x2 - x1)} height={22} fill="transparent" />
                </g>
              );
            })}
            {/* What you've read, glowing on the line */}
            {showRead &&
              geo.readIdx.map((r, i) =>
                r ? <rect key={`r${i}`} x={geo.x(i) - 0.6} y={BASE + 1} width={1.8} height={12} rx={0.9} className="fill-amber-300" style={{ filter: 'drop-shadow(0 0 2px rgba(252,211,77,0.9))' }} pointerEvents="none" /> : null
              )}
          </svg>
          {hoverArc && hp && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[130%] whitespace-nowrap rounded-full border border-border/40 bg-popover/95 px-3 py-1 text-xs text-foreground shadow-lg"
              style={{ left: `${hoverArc.x}%`, top: `${hoverArc.y}%` }}
            >
              {chName(hp.a)} ↔ {chName(hp.b)} <span className="text-foreground/50">· tap to see why</span>
            </div>
          )}
          <div className="relative h-4 text-[10px] text-foreground/40 mt-1">
            <span className="absolute left-0">Genesis</span>
            <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${(geo.x(geo.spans[data.books.indexOf('Mat')].start) / W) * 100}%` }}>
              OT | NT
            </span>
            <span className="absolute right-0">Revelation</span>
          </div>
        </div>
      </div>

      <p className="mt-2 text-xs text-foreground/45">
        {active !== null ? `${bookFromStep(data.books[active])} — tap again to clear.` : 'Hover an arc to see the two chapters it joins, and tap it to see why. Tap a book on the line to light up its connections.'}
      </p>

      {pickedPath && <WhyConnected a={ref(Math.min(pickedPath.a, pickedPath.b))} b={ref(Math.max(pickedPath.a, pickedPath.b))} onOpen={onOpen} onClose={() => setPicked(null)} />}

      {book !== null && (
        <div className="mt-4">
          <h4 className="text-sm font-medium text-foreground mb-2">Strongest links from {bookFromStep(data.books[book])}</h4>
          {topLinks.length === 0 && <p className="text-sm text-foreground/50">No strong links for this book in the top 6,000.</p>}
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {topLinks.map((l, i) => (
              <li key={i} className="flex items-center gap-2 text-sm">
                <button type="button" onClick={() => onOpen(ref(l.from))} className="text-foreground/75 hover:text-foreground hover:underline">
                  {chName(l.from)}
                </button>
                <span className="text-foreground/30">↔</span>
                <button type="button" onClick={() => onOpen(ref(l.to))} className="text-foreground/75 hover:text-foreground hover:underline">
                  {chName(l.to)}
                </button>
                <button type="button" onClick={() => setPicked(geo.paths.findIndex(p => (p.a === l.from && p.b === l.to) || (p.a === l.to && p.b === l.from)))} className="text-xs text-foreground/45 hover:text-foreground">
                  why?
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
