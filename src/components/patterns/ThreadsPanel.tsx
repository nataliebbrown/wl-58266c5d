import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Waypoints } from 'lucide-react';
import type { BibleReference } from '@/lib/bibleApi';
import { THEMES } from '@/lib/patterns/themes';
import { PROMISES } from '@/lib/patterns/promises';
import { COVENANTS, REPEATED_PATTERNS } from '@/lib/patterns/stories';
import { getConnections, getQuotes, type Connection, type QuoteEntry } from '@/lib/patterns/data';
import { NT_START, biblePosition } from '@/lib/patterns/views';
import { useDraftPreview } from '@/components/timewalk/useDateSystem';
import { DraftBadge } from '@/components/timewalk/FindCard';

interface Props {
  book: string;
  chapter: number;
  focusVerse: number | null;
  onGoToReference: (ref: BibleReference) => void;
}

const inChapter = (r: BibleReference, book: string, chapter: number) => r.book === book && r.chapter === chapter;
const one = (b: string) => (b === 'Psalms' ? 'Psalm' : b);

/** Arcs from this chapter to everywhere it reaches, across the whole Bible */
function ReachLine({ from, to, onPick }: { from: number; to: { pos: number; label: string; ref: BibleReference }[]; onPick: (ref: BibleReference) => void }) {
  const W = 400;
  const BASE = 70;
  const x = (p: number) => 6 + p * (W - 12);
  const nt = x(NT_START);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${BASE + 10}`} className="h-auto w-full overflow-visible" aria-hidden>
        <style>{`@keyframes wl-reach{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}`}</style>
        <line x1={x(0)} x2={nt - 2} y1={BASE} y2={BASE} className="stroke-foreground/25" strokeWidth={3} strokeLinecap="round" />
        <line x1={nt + 2} x2={x(1)} y1={BASE} y2={BASE} className="stroke-foreground/40" strokeWidth={3} strokeLinecap="round" />
        {to.map((t, i) => {
          const x1 = x(Math.min(from, t.pos));
          const x2 = x(Math.max(from, t.pos));
          const rx = Math.max((x2 - x1) / 2, 4);
          const d = `M${x1.toFixed(1)} ${BASE}A${rx.toFixed(1)} ${Math.min(BASE - 6, rx * 0.6 + 4).toFixed(1)} 0 0 1 ${Math.max(x2, x1 + 6).toFixed(1)} ${BASE}`;
          return (
            <g key={i} className="cursor-pointer" onClick={() => onPick(t.ref)}>
              <title>{t.label}</title>
              <path d={d} fill="none" pathLength={1} strokeDasharray={1} className="stroke-foreground/55 hover:stroke-foreground" strokeWidth={1.3} style={{ animation: `wl-reach .9s ease-out ${(0.1 + i * 0.06).toFixed(2)}s both` }} />
              <circle cx={x(t.pos)} cy={BASE} r={2.6} className="fill-foreground/70" />
            </g>
          );
        })}
        <circle cx={x(from)} cy={BASE} r={9} className="fill-foreground/15" />
        <circle cx={x(from)} cy={BASE} r={4.5} className="fill-foreground" />
      </svg>
      <div className="relative mt-0.5 h-3.5 text-[9px] uppercase tracking-[0.14em] text-foreground/40">
        <span className="absolute left-0">Genesis</span>
        <span className="absolute -translate-x-1/2" style={{ left: `${(nt / W) * 100}%` }}>
          NT
        </span>
        <span className="absolute right-0">Revelation</span>
      </div>
    </div>
  );
}

/**
 * The Threads tool: where this chapter sits in the whole story. Arcs to where it reaches, the
 * threads running through it (each one opens its journey), and where it quotes or is quoted.
 */
export function ThreadsPanel({ book, chapter, focusVerse, onGoToReference }: Props) {
  const navigate = useNavigate();
  const preview = useDraftPreview();
  const [conns, setConns] = useState<Connection[] | null>(null);
  const [quotes, setQuotes] = useState<QuoteEntry[]>([]);

  useEffect(() => {
    let cancelled = false;
    setConns(null);
    getConnections(book, chapter).then(c => !cancelled && setConns(c));
    getQuotes().then(q => !cancelled && setQuotes(q));
    return () => {
      cancelled = true;
    };
  }, [book, chapter]);

  const strongest = useMemo(() => {
    if (!conns) return [];
    const pool = focusVerse ? conns.filter(c => c.fromVerse === focusVerse) : conns;
    return [...pool].sort((a, b) => b.votes - a.votes).slice(0, 10);
  }, [conns, focusVerse]);

  const threads = useMemo(() => {
    const ok = <T extends { reviewed: boolean }>(x: T) => preview || x.reviewed;
    const items: { key: string; kind: string; title: string; reviewed: boolean; href: string; at?: string }[] = [];
    THEMES.filter(ok).forEach(t => {
      const here = t.points.find(p => inChapter(p.ref, book, chapter));
      if (here) items.push({ key: `t-${t.id}`, kind: 'Thread', title: t.title, reviewed: t.reviewed, href: `/patterns?view=themes&thread=${t.id}`, at: here.label });
    });
    PROMISES.filter(ok).forEach(p => [p.ot, ...p.nt].some(x => inChapter(x.ref, book, chapter)) && items.push({ key: `p-${p.id}`, kind: 'Promise', title: p.title, reviewed: p.reviewed, href: '/patterns?view=promises' }));
    REPEATED_PATTERNS.filter(ok).forEach(p => p.instances.some(x => inChapter(x.ref, book, chapter)) && items.push({ key: `r-${p.id}`, kind: 'Pattern', title: p.title, reviewed: p.reviewed, href: '/patterns?view=repeated' }));
    COVENANTS.filter(ok).forEach(c => [c.ref, ...c.fulfillmentRefs].some(x => inChapter(x.ref, book, chapter)) && items.push({ key: `c-${c.id}`, kind: 'Covenant', title: c.name, reviewed: c.reviewed, href: '/patterns?view=covenants' }));
    return items;
  }, [book, chapter, preview]);

  const quoting = quotes.filter(q => inChapter(q.nt, book, chapter) && (!focusVerse || q.nt.verse === focusVerse));
  const quotedBy = quotes.filter(q => q.ot.some(o => inChapter(o.ref, book, chapter) && (!focusVerse || o.ref.verse === focusVerse)));

  if (conns === null) return <div className="h-24 animate-pulse rounded-2xl bg-foreground/[0.04]" />;

  const scope = focusVerse ? `${one(book)} ${chapter}:${focusVerse}` : `${one(book)} ${chapter}`;
  const chip = (label: string, ref: BibleReference, key: string) => (
    <button key={key} type="button" onClick={() => onGoToReference(ref)} className="rounded-full border border-border/50 px-2 py-0.5 text-[11px] text-foreground/65 transition-colors hover:bg-foreground/[0.04] hover:text-foreground">
      {label}
    </button>
  );
  const nothing = !strongest.length && !threads.length && !quoting.length && !quotedBy.length;

  return (
    <div className="space-y-6 font-sans">
      {/* Where it reaches */}
      <section>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-foreground/45">Where {scope} reaches</p>
        {strongest.length ? (
          <>
            <div className="mt-3">
              <ReachLine from={biblePosition({ book, chapter })} to={strongest.map(c => ({ pos: biblePosition(c.ref), label: c.label, ref: c.ref }))} onPick={onGoToReference} />
            </div>
            <p className="mt-2 text-xs text-foreground/50">
              {strongest.length} of the passages readers link to it most often. Tap an arc or a passage to go there.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1">{strongest.map((c, i) => chip(focusVerse ? c.label : `v.${c.fromVerse} → ${c.label}`, c.ref, `${c.label}-${i}`))}</div>
          </>
        ) : (
          <p className="mt-2 text-sm text-foreground/55">{focusVerse ? `No strong links from v. ${focusVerse}. Tap the verse again to see the whole chapter.` : 'No strong links for this chapter.'}</p>
        )}
      </section>

      {threads.length > 0 && (
        <section>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-foreground/45">Threads running through {one(book)} {chapter}</p>
          <ul className="mt-2 space-y-1.5">
            {threads.map(t => (
              <li key={t.key}>
                <button type="button" onClick={() => navigate(t.href)} className="group flex w-full items-center gap-3 rounded-2xl border border-border/30 px-3.5 py-2.5 text-left transition-colors hover:border-foreground/25 hover:bg-foreground/[0.04]">
                  <Waypoints className="h-4 w-4 shrink-0 text-foreground/45" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] text-foreground/45">
                      {t.kind}
                      {t.at ? ` · stops at ${t.at}` : ''}
                    </span>
                    <span className="block text-sm text-foreground/85">
                      {t.title}
                      {!t.reviewed && <DraftBadge />}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-foreground/30 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground/70" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {quoting.length > 0 && (
        <section>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-foreground/45">Quotes the Old Testament</p>
          <div className="mt-2 flex flex-wrap gap-1">{quoting.flatMap(q => q.ot.map(o => chip(`v.${q.nt.verse} ← ${o.label}`, o.ref, `${q.ntLabel}-${o.label}`)))}</div>
        </section>
      )}

      {quotedBy.length > 0 && (
        <section>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-foreground/45">Quoted in the New Testament</p>
          <div className="mt-2 flex flex-wrap gap-1">{quotedBy.slice(0, 16).map(q => chip(q.ntLabel, q.nt, q.ntLabel))}</div>
        </section>
      )}

      {nothing && <p className="text-sm text-foreground/55">Nothing charted for {scope} yet.</p>}

      <button type="button" onClick={() => navigate('/patterns')} className="inline-flex items-center gap-1.5 text-sm text-foreground/60 transition-colors hover:text-foreground">
        Explore more in Pattern Explorer <ArrowRight className="h-3.5 w-3.5" />
      </button>
      <p className="text-[10px] text-foreground/35">Links ranked by OpenBible.info reader votes (CC BY 4.0). Quotations: Free Use Bible API.</p>
    </div>
  );
}

