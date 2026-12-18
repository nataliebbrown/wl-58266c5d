import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, Waypoints } from 'lucide-react';
import { getReach, type Reach } from '@/lib/patterns/reach';
import { TryAgainNote } from '@/components/ui/try-again-note';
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
/** The label Sophia's notes use for a linked passage ("John 1:3", "Colossians 1:16–18") */
const noteLabel = (c: Connection) => `${one(c.ref.book)} ${c.ref.chapter}:${c.ref.verse}${c.ref.endVerse && c.ref.endVerse !== c.ref.verse ? `–${c.ref.endVerse}` : ''}`;

/** Arcs from this chapter to everywhere it reaches, across the whole Bible */
function ReachLine({ from, to, onPick, active, onHover }: { from: number; to: { pos: number; label: string; ref: BibleReference }[]; onPick: (ref: BibleReference) => void; active?: number | null; onHover?: (i: number | null) => void }) {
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
            <g key={i} className="cursor-pointer" onClick={() => onPick(t.ref)} onMouseEnter={() => onHover?.(i)} onMouseLeave={() => onHover?.(null)}>
              <title>{t.label}</title>
              <path d={d} fill="none" pathLength={1} strokeDasharray={1} className={`transition-[stroke,stroke-width] ${active === i ? 'stroke-foreground' : active != null ? 'stroke-foreground/25' : 'stroke-foreground/55 hover:stroke-foreground'}`} strokeWidth={active === i ? 2.2 : 1.3} style={{ animation: `wl-reach .9s ease-out ${(0.1 + i * 0.06).toFixed(2)}s both` }} />
              <circle cx={x(t.pos)} cy={BASE} r={active === i ? 3.6 : 2.6} className="fill-foreground/70" />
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

  // Sophia's explanation of how it connects (written once and shared)
  const [reach, setReach] = useState<Reach | null>(null);
  const [reachState, setReachState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [hovered, setHovered] = useState<number | null>(null);
  const [reachAttempt, setReachAttempt] = useState(0);
  useEffect(() => {
    setReach(null);
    setHovered(null);
    if (!strongest.length) return setReachState('idle');
    let live = true;
    setReachState('loading');
    getReach(book, chapter, focusVerse, strongest.map(c => ({ fromVerse: c.fromVerse, ref: c.ref })))
      .then(r => live && (setReach(r), setReachState('idle')))
      .catch(() => live && setReachState('error'));
    return () => {
      live = false;
    };
  }, [strongest, reachAttempt]); // eslint-disable-line react-hooks/exhaustive-deps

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
              <ReachLine
                from={biblePosition({ book, chapter })}
                to={strongest.map(c => ({ pos: biblePosition(c.ref), label: c.label, ref: c.ref }))}
                onPick={onGoToReference}
                active={hovered}
                onHover={setHovered}
              />
            </div>
            <p className="mt-2 text-xs text-foreground/50">
              {strongest.length} of the passages readers link to it most often. Tap an arc or a passage to go there.
            </p>

            {/* How they connect: Sophia expounds the thread, then each link */}
            {reach ? (
              <div className="mt-4 animate-in fade-in duration-500">
                <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-foreground/45">
                  <Sparkles className="h-3 w-3" /> How they connect
                </p>
                <p className="mt-2 font-scripture text-[15px] leading-7 text-foreground/85">{reach.overview}</p>
                <ol className="mt-3 space-y-1">
                  {strongest.map((c, i) => {
                    const note = reach.links.find(l => l.label === noteLabel(c))?.note;
                    return (
                      <li key={`${c.label}-${i}`}>
                        <button
                          type="button"
                          onClick={() => onGoToReference(c.ref)}
                          onMouseEnter={() => setHovered(i)}
                          onMouseLeave={() => setHovered(null)}
                          onFocus={() => setHovered(i)}
                          onBlur={() => setHovered(null)}
                          className={`w-full rounded-2xl px-3 py-2.5 text-left transition-colors ${hovered === i ? 'bg-foreground/[0.06]' : 'hover:bg-foreground/[0.04]'}`}
                        >
                          <span className="flex items-center gap-1.5 text-[13px] font-medium text-foreground/90">
                            {focusVerse ? c.label : `v.${c.fromVerse} → ${c.label}`}
                            <ArrowRight className="h-3 w-3 text-foreground/35" />
                          </span>
                          {note && <span className="mt-0.5 block text-[13px] leading-relaxed text-foreground/65">{note}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ol>
                {reach.aboutGod && <p className="mt-3 border-l-2 border-[#3977C4]/50 pl-3 font-scripture text-[14px] italic leading-6 text-foreground/75 dark:border-[#79A4D8]/50">{reach.aboutGod}</p>}
                <p className="mt-2 text-[10px] text-foreground/35">Written by Sophia from the passages themselves (BSB).</p>
              </div>
            ) : (
              <>
                <div className="mt-2.5 flex flex-wrap gap-1">{strongest.map((c, i) => chip(focusVerse ? c.label : `v.${c.fromVerse} → ${c.label}`, c.ref, `${c.label}-${i}`))}</div>
                {reachState === 'loading' && (
                  <div className="mt-4 space-y-2" aria-live="polite">
                    <p className="flex items-center gap-1.5 text-xs text-foreground/50">
                      <Sparkles className="h-3 w-3 animate-pulse" /> Sophia is tracing how these connect…
                    </p>
                    <div className="h-3 w-11/12 animate-pulse rounded bg-foreground/[0.06]" />
                    <div className="h-3 w-4/5 animate-pulse rounded bg-foreground/[0.06]" />
                    <div className="h-3 w-2/3 animate-pulse rounded bg-foreground/[0.06]" />
                  </div>
                )}
                {reachState === 'error' && <TryAgainNote message="Sophia couldn’t explain these links just now." onRetry={() => setReachAttempt(a => a + 1)} className="mt-1" />}
              </>
            )}

            <button type="button" onClick={() => navigate('/patterns')} className="mt-4 inline-flex items-center gap-1.5 text-sm text-foreground/60 transition-colors hover:text-foreground">
              Explore more in Pattern Explorer <ArrowRight className="h-3.5 w-3.5" />
            </button>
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

      {!strongest.length && (
        <button type="button" onClick={() => navigate('/patterns')} className="inline-flex items-center gap-1.5 text-sm text-foreground/60 transition-colors hover:text-foreground">
          Explore more in Pattern Explorer <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
      <p className="text-[10px] text-foreground/35">Links ranked by OpenBible.info reader votes (CC BY 4.0). Quotations: Free Use Bible API.</p>
    </div>
  );
}

