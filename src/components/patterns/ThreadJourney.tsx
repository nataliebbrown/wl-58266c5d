import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bookmark, Check, Link2, MessageCircle, Sparkles } from 'lucide-react';
import { fetchPassage, type BibleReference } from '@/lib/bibleApi';
import type { Theme } from '@/lib/patterns/themes';
import { biblePosition, endVerseFromLabel } from '@/lib/patterns/views';
import { getConnections } from '@/lib/patterns/data';
import { saveInsight } from '@/lib/insights';
import { DraftBadge } from '@/components/timewalk/FindCard';
import { BibleLine } from './BibleLine';

/** The verse (or short range) a stop points to, in the BSB */
export function useVerseText(ref: BibleReference, endVerse?: number) {
  const [text, setText] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    // Nothing to fetch yet (no passage), or a new passage: back to loading
    setText(undefined);
    if (!ref.book || !ref.chapter) return;
    let live = true;
    const last = endVerse ?? ref.verse;
    fetchPassage({ book: ref.book, chapter: ref.chapter, verse: ref.verse, ...(endVerse ? { endVerse } : {}) }, { translation: 'BSB' })
      .then(p => {
        if (!live) return;
        const verses = p.verses.filter(v => !ref.verse || (v.number >= ref.verse && v.number <= (last ?? ref.verse)));
        setText(verses.map(v => v.text.trim()).join(' ') || null);
      })
      .catch(() => live && setText(null));
    return () => {
      live = false;
    };
  }, [ref.book, ref.chapter, ref.verse, endVerse]);
  return text;
}

function Stop({ index, total, point, active, onOpen, refEl }: { index: number; total: number; point: Theme['points'][number]; active: boolean; onOpen: (ref: BibleReference) => void; refEl: (el: HTMLElement | null) => void }) {
  const endVerse = endVerseFromLabel(point.label);
  const text = useVerseText(point.ref, endVerse);
  return (
    <section ref={refEl} data-stop={index} className={`flex min-h-[52vh] flex-col justify-center py-10 transition-opacity duration-500 ${active ? 'opacity-100' : 'opacity-35'}`}>
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/45">
        {index + 1} of {total}
      </p>
      <h3 className="mt-2 font-serif text-3xl text-foreground/90 sm:text-4xl">{point.label}</h3>
      <blockquote className="mt-4 max-w-2xl border-l-2 border-foreground/25 pl-4 font-scripture text-lg leading-relaxed text-foreground/85">
        {text === undefined ? <span className="block h-14 w-full max-w-lg animate-pulse rounded bg-foreground/[0.06]" /> : text}
      </blockquote>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-foreground/70">{point.note}</p>
      <button type="button" onClick={() => onOpen({ ...point.ref, ...(endVerse ? { endVerse } : {}) })} className="mt-4 inline-flex items-center gap-1.5 self-start text-sm text-foreground/60 transition-colors hover:text-foreground">
        Read it in context <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </section>
  );
}

/**
 * One thread walked from start to finish: each stop's verse in turn, with the Bible line
 * above drawing the thread as you scroll, and what it shows about God at the end.
 */
export function ThreadJourney({ theme, next, onBack, onNext, onOpen }: { theme: Theme; next?: Theme; onBack: () => void; onNext: (id: string) => void; onOpen: (ref: BibleReference) => void }) {
  const navigate = useNavigate();
  const positions = theme.points.map(p => biblePosition(p.ref));
  const [active, setActive] = useState(0);
  const [reached, setReached] = useState(0);
  const [saved, setSaved] = useState(false);
  const stops = useRef<(HTMLElement | null)[]>([]);
  const top = useRef<HTMLDivElement>(null);

  // A new thread starts at the top
  useEffect(() => {
    setActive(0);
    setReached(0);
    setSaved(false);
    top.current?.scrollIntoView({ block: 'start' });
  }, [theme.id]);

  // The stop in the middle of the screen is the one in view; the thread draws up to it
  useEffect(() => {
    const io = new IntersectionObserver(
      entries => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const i = Number((e.target as HTMLElement).dataset.stop);
          setActive(i);
          setReached(r => Math.max(r, i));
        }
      },
      { rootMargin: '-45% 0px -45% 0px' }
    );
    stops.current.forEach(el => el && io.observe(el));
    return () => io.disconnect();
  }, [theme.id]);

  // Where readers link one stop to the next (the cross-reference data, either direction)
  const [linked, setLinked] = useState<boolean[]>([]);
  useEffect(() => {
    let live = true;
    setLinked([]);
    const pts = theme.points;
    Promise.all(
      pts.slice(1).map(async (p, i) => {
        const a = pts[i].ref;
        const [fromA, fromB] = await Promise.all([getConnections(a.book, a.chapter), getConnections(p.ref.book, p.ref.chapter)]);
        return fromA.some(c => c.ref.book === p.ref.book && c.ref.chapter === p.ref.chapter) || fromB.some(c => c.ref.book === a.book && c.ref.chapter === a.chapter);
      })
    ).then(r => live && setLinked(r));
    return () => {
      live = false;
    };
  }, [theme.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const goTo = (i: number) => stops.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const first = theme.points[0];
  const last = theme.points[theme.points.length - 1];

  return (
    <div ref={top} className="scroll-mt-4">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-foreground/55 transition-colors hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> All threads
      </button>
      <h2 className="mt-4 font-serif text-4xl text-foreground/90 sm:text-5xl">
        {theme.title}
        {!theme.reviewed && <DraftBadge />}
      </h2>
      {theme.by === 'sophia' && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-foreground/50">
          <Sparkles className="h-3.5 w-3.5" /> Traced by Sophia · every stop checked as a real verse
        </p>
      )}
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-foreground/65">{theme.summary}</p>
      <p className="mt-2 text-sm text-foreground/45">
        {theme.points.length} stops · {first.label} to {last.label}
      </p>

      {/* The thread across the whole Bible, drawing itself as you go */}
      <div
        className="sticky top-0 z-10 -mx-4 mt-6 px-4 pb-6 pt-4 sm:-mx-8 sm:px-8"
        // The page's own background, pinned to the screen so it lines up exactly: the stops scroll under it
        // with no box and no blur (blur with a mask flickers in Chrome)
        style={{ background: 'var(--module-bg)', backgroundAttachment: 'fixed' }}
      >
        {/* A soft edge below, so text fades as it passes under */}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-full h-8" style={{ background: 'var(--module-bg)', backgroundAttachment: 'fixed', maskImage: 'linear-gradient(to bottom, #000, transparent)', WebkitMaskImage: 'linear-gradient(to bottom, #000, transparent)' }} />
        <BibleLine positions={positions} reached={reached} active={active} onSelect={goTo} />
      </div>

      <div>
        {theme.points.map((p, i) => (
          <div key={`${theme.id}-${i}`}>
            <Stop index={i} total={theme.points.length} point={p} active={i === active} onOpen={onOpen} refEl={el => (stops.current[i] = el)} />
            {linked[i] && (
              <p className="-mt-4 mb-2 inline-flex items-center gap-1.5 text-xs text-foreground/45">
                <Link2 className="h-3.5 w-3.5" /> Readers link this passage to the next stop
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Where the thread leads */}
      <section className="mb-6 mt-4 rounded-3xl border border-border/30 bg-foreground/[0.03] px-6 py-7">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/45">What this shows about God</p>
        <p className="mt-3 max-w-2xl font-serif text-2xl leading-snug text-foreground/90">{theme.aboutGod}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              saveInsight({ title: theme.title, content: theme.aboutGod, theme: theme.title, tags: ['thread'], source: { type: 'bible', reference: `${first.label} to ${last.label}` } });
              setSaved(true);
            }}
            disabled={saved}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border/60 px-4 text-sm text-foreground/80 transition-colors hover:bg-foreground/[0.05] disabled:opacity-70"
          >
            {saved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />} {saved ? 'Saved to your journal' : 'Save as an insight'}
          </button>
          <button
            type="button"
            onClick={() =>
              navigate('/chat', {
                state: { prompt: `I just walked the thread "${theme.title}" through the Bible (${theme.points.map(p => p.label).join(', ')}). Ask me what stood out, then help me see what it shows about God.` },
              })
            }
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border/60 px-4 text-sm text-foreground/80 transition-colors hover:bg-foreground/[0.05]"
          >
            <MessageCircle className="h-4 w-4" /> Talk it over with Sophia
          </button>
          {next && (
            <button type="button" onClick={() => onNext(next.id)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90">
              Next thread: {next.title} <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
