import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Handshake, Loader2, Mountain, Play, Search, Sparkles, Waypoints, X } from 'lucide-react';
import type { BibleReference } from '@/lib/bibleApi';
import { THEMES } from '@/lib/patterns/themes';
import { PROMISES, type PromisePair } from '@/lib/patterns/promises';
import {
  COVENANTS,
  COVENANT_CAVEAT,
  LINE_MARKERS,
  LINE_NOTES,
  NAMES_OF_GOD,
  REPEATED_PATTERNS,
  STORY_PLACES,
} from '@/lib/patterns/stories';
import { PATTERNS_ATTRIBUTION, getLine, getQuotes, type LinePerson, type QuoteEntry } from '@/lib/patterns/data';
import { forgetSophiaThread, getSophiaThreads, traceThread } from '@/lib/patterns/sophiaThreads';
import { DOORS, LENSES, biblePosition, doorSub, doorTarget, getView, isAvailable, viewsIn, type ViewId } from '@/lib/patterns/views';
import { KEY_WORDS } from '@/lib/translationBridge/keyWords';
import { bookFromStep, displayStrong, formatTranslit, getOccurrences, searchLexicon, stepCode, type LexiconHit, type Occurrences } from '@/lib/originalLanguage';
import { getPlacePhotos, type Photo } from '@/lib/timewalk/data';
import { ArcWeb } from '@/components/patterns/ArcWeb';
import { BibleLine } from '@/components/patterns/BibleLine';
import { BookBars } from '@/components/patterns/BookBars';
import { PeopleWeb } from '@/components/patterns/PeopleWeb';
import { StoryIntro } from '@/components/patterns/StoryIntro';
import { ThreadJourney } from '@/components/patterns/ThreadJourney';
import { TodaysConnection } from '@/components/patterns/TodaysConnection';
import { StepIntoMoment } from '@/components/timewalk/StepIntoMoment';
import { LexiconCard } from '@/components/original/LexiconCard';
import { PersonCard } from '@/components/timewalk/PersonCard';
import { PhotoCredit, PhotoThumb } from '@/components/timewalk/PhotoViewer';
import { DraftBadge } from '@/components/timewalk/FindCard';
import { useDraftPreview } from '@/components/timewalk/useDateSystem';
import { friendlyError } from '@/lib/aiRequest';
import { TryAgainNote } from '@/components/ui/try-again-note';

const PENDING = 'These notes are being reviewed and will appear here soon. The data-driven views (Every connection, OT in the NT, Promised line, Word threads, People web) are ready now.';
const INTRO_KEY = 'wl-patterns-intro-seen';

const DOOR_ICONS: Record<string, typeof Handshake> = { promise: Handshake, thread: Waypoints, jesus: BookOpen, land: Mountain };

export default function Patterns() {
  const navigate = useNavigate();
  const preview = useDraftPreview();
  // Where you are lives in the address (?view=…&thread=…), so Back steps out one level at a time
  const [params, setParams] = useSearchParams();
  const viewParam = params.get('view');
  const view = getView(viewParam) && isAvailable(viewParam as ViewId, preview) ? (viewParam as ViewId) : null;
  const threadId = view === 'themes' ? params.get('thread') : null;
  const go = (next: { view?: ViewId | null; thread?: string | null }) => {
    const p = new URLSearchParams();
    if (next.view) p.set('view', next.view);
    if (next.thread) p.set('thread', next.thread);
    setParams(p);
  };

  // First visit: the story plays before the ways in
  const [introOpen, setIntroOpen] = useState(() => {
    try {
      return localStorage.getItem(INTRO_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const closeIntro = () => {
    setIntroOpen(false);
    try {
      localStorage.setItem(INTRO_KEY, '1');
    } catch {
      /* it just plays again next time */
    }
  };

  // Each new place starts at the top
  useEffect(() => {
    document.querySelector('[data-patterns-scroll]')?.scrollTo({ top: 0 });
  }, [view, threadId]);

  const openBible = (ref: BibleReference) => navigate('/bible', { state: { initialReference: ref } });
  const current = view ? getView(view)! : null;

  return (
    <div data-patterns-scroll className="h-full overflow-auto">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-12 font-sans">
        {!view ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-semibold text-foreground">Pattern Explorer</h2>
                <p className="text-foreground/55 leading-relaxed max-w-xl mt-1">
                  The Bible is one story with one hero. See how its threads, promises, people and places connect, and what they reveal about God.
                </p>
              </div>
              {!introOpen && (
                <button type="button" onClick={() => setIntroOpen(true)} className="inline-flex items-center gap-1.5 text-sm text-foreground/50 transition-colors hover:text-foreground">
                  <Play className="h-3.5 w-3.5" /> Watch the opening
                </button>
              )}
            </div>
            {introOpen && (
              <div className="mt-6">
                <StoryIntro onDone={closeIntro} />
              </div>
            )}
            <TodaysConnection onOpen={openBible} onSeeAll={() => go({ view: 'arcs' })} />
            <Landing preview={preview} onView={v => go({ view: v })} />
          </>
        ) : (
          <>
            {threadId ? null : (
              <>
                <button type="button" onClick={() => go({})} className="inline-flex items-center gap-1.5 text-sm text-foreground/55 transition-colors hover:text-foreground">
                  <ArrowLeft className="h-3.5 w-3.5" /> Pattern Explorer
                </button>
                <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/45">{LENSES.find(l => l.id === current!.lens)!.title}</p>
                <div className="flex items-center gap-0 border-b border-border/20 mt-2 mb-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                  {viewsIn(current!.lens, preview).map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => go({ view: t.id })}
                      className={`px-3.5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                        view === t.id ? 'border-foreground/60 text-foreground' : 'border-transparent text-foreground/40 hover:text-foreground/60'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <p className="text-sm text-foreground/50 mb-6">{current!.blurb}</p>
              </>
            )}

            {view === 'arcs' && <ArcWeb onOpen={openBible} />}
            {view === 'themes' && <ThemesTab preview={preview} threadId={threadId} traceTopic={params.get('trace')} onThread={id => go({ view: 'themes', thread: id })} onOpen={openBible} />}
            {view === 'promises' && <PromisesTab preview={preview} onOpen={openBible} />}
            {view === 'repeated' && <RepeatedTab preview={preview} onOpen={openBible} />}
            {view === 'quotes' && <QuotesTab onOpen={openBible} />}
            {view === 'line' && <LineTab preview={preview} onOpen={openBible} />}
            {view === 'places' && <PlacesTab preview={preview} onOpen={openBible} />}
            {view === 'covenants' && <CovenantsTab preview={preview} onOpen={openBible} />}
            {view === 'names' && <NamesTab preview={preview} onOpen={openBible} />}
            {view === 'words' && <WordsTab onOpen={openBible} />}
            {view === 'people' && <PeopleWeb onOpen={openBible} />}
          </>
        )}

        <p className="mt-10 text-[11px] leading-relaxed text-foreground/35">
          {PATTERNS_ATTRIBUTION.crossRefs}. {PATTERNS_ATTRIBUTION.quotes}. {PATTERNS_ATTRIBUTION.people}.
        </p>
      </div>
    </div>
  );
}

// ============ The landing: four ways in, then every view by lens ============

function Landing({ preview, onView }: { preview: boolean; onView: (v: ViewId) => void }) {
  return (
    <>
      <h3 className="mt-10 text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/45">Where would you like to start?</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {DOORS.map(d => {
          const target = doorTarget(d, preview);
          if (!target) return null;
          const Icon = DOOR_ICONS[d.id] ?? Waypoints;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onView(target)}
              className="group flex items-start gap-4 rounded-3xl border border-border/30 bg-foreground/[0.025] px-5 py-5 text-left transition-colors hover:border-foreground/25 hover:bg-foreground/[0.05]"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground/[0.07]">
                <Icon className="h-5 w-5 text-foreground/75" strokeWidth={1.6} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2 font-serif text-xl text-foreground/90">
                  {d.title}
                  <ArrowRight className="h-4 w-4 shrink-0 text-foreground/35 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground/70" />
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-foreground/60">{doorSub(d, target)}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* The whole web, for anyone who wants to wander */}
      <button
        type="button"
        onClick={() => onView('arcs')}
        className="group mt-3 flex w-full items-center gap-4 rounded-3xl border border-border/30 px-5 py-4 text-left transition-colors hover:border-foreground/25 hover:bg-foreground/[0.04]"
      >
        <svg viewBox="0 0 120 40" className="h-10 w-28 shrink-0" aria-hidden>
          {[
            [6, 114, 34],
            [20, 90, 26],
            [34, 70, 16],
            [50, 108, 24],
            [70, 100, 12],
          ].map(([a, b, h], i) => (
            <path key={i} d={`M${a} 38A${(b - a) / 2} ${h} 0 0 1 ${b} 38`} fill="none" className="stroke-foreground/45" strokeWidth={1} />
          ))}
          <line x1={4} x2={116} y1={38.5} y2={38.5} className="stroke-foreground/40" strokeWidth={2} />
        </svg>
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-lg text-foreground/90">See every connection</span>
          <span className="block text-sm text-foreground/55">Every chapter of the Bible, joined by the cross-references readers find most often</span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-foreground/35 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground/70" />
      </button>

      <h3 className="mt-12 text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/45">Every view</h3>
      <div className="mt-3 grid gap-6 sm:grid-cols-3">
        {LENSES.map(l => {
          const views = viewsIn(l.id, preview);
          if (!views.length) return null;
          return (
            <div key={l.id}>
              <p className="font-serif text-lg text-foreground/85">{l.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-foreground/45">{l.sub}</p>
              <ul className="mt-3 space-y-0.5">
                {views.map(v => (
                  <li key={v.id}>
                    <button type="button" onClick={() => onView(v.id)} className="-mx-2 flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm text-foreground/70 transition-colors hover:bg-foreground/[0.04] hover:text-foreground">
                      {v.label}
                      <ArrowRight className="h-3.5 w-3.5 text-foreground/30" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ============ Shared bits ============

type Opener = { onOpen: (ref: BibleReference) => void };

function RefChip({ label, refTo, onOpen }: { label: string; refTo: BibleReference } & Opener) {
  return (
    <button
      type="button"
      onClick={() => onOpen(refTo)}
      className="rounded-full border border-border/50 px-2 py-0.5 text-[11px] text-foreground/65 hover:text-foreground hover:bg-foreground/[0.04] transition-colors"
    >
      {label}
    </button>
  );
}

function AboutGod({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3 rounded-xl bg-hl-green/10 px-3 py-2">
      <p className="text-[11px] font-medium uppercase tracking-wide text-foreground/45">What this reveals about God</p>
      <p className="text-sm leading-relaxed text-foreground/80 mt-0.5">{children}</p>
    </div>
  );
}

function Pending() {
  return <p className="text-sm text-foreground/50">{PENDING}</p>;
}

function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <article className={`rounded-2xl border border-border/30 px-4 py-3.5 ${className}`}>{children}</article>;
}

const visible = <T extends { reviewed: boolean }>(items: T[], preview: boolean) => items.filter(i => preview || i.reviewed);

// ============ Threads: pick one, then walk it ============

function ThemesTab({ preview, threadId, traceTopic, onThread, onOpen }: { preview: boolean; threadId: string | null; traceTopic?: string | null; onThread: (id: string | null) => void } & Opener) {
  const themes = visible(THEMES, preview);
  const [traced, setTraced] = useState(() => getSophiaThreads());
  const all = [...traced, ...themes];
  const open = all.find(t => t.id === threadId);
  if (open) {
    const list = open.by === 'sophia' ? traced : themes;
    const next = list[(list.indexOf(open as never) + 1) % list.length];
    return <ThreadJourney theme={open} next={next && next.id !== open.id ? next : undefined} onBack={() => onThread(null)} onNext={onThread} onOpen={onOpen} />;
  }
  const card = (t: (typeof all)[number], onForget?: () => void) => (
    <div key={t.id} className="group relative flex flex-col rounded-3xl border border-border/30 bg-foreground/[0.02] transition-colors hover:border-foreground/25 hover:bg-foreground/[0.05]">
      <button type="button" onClick={() => onThread(t.id)} className="flex flex-col px-5 pb-4 pt-5 text-left">
        <span className="pr-6 font-serif text-xl text-foreground/90">
          {t.title}
          {!t.reviewed && <DraftBadge />}
        </span>
        <span className="mt-1 line-clamp-2 text-sm leading-relaxed text-foreground/60">{t.summary}</span>
        <span className="mt-4 block">
          <BibleLine positions={t.points.map(p => biblePosition(p.ref))} compact />
        </span>
        <span className="mt-2 flex items-center justify-between text-xs text-foreground/45">
          {t.points.length} stops · {t.points[0].label} to {t.points[t.points.length - 1].label}
          <span className="inline-flex items-center gap-1 text-foreground/60 group-hover:text-foreground">
            Walk it <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </span>
      </button>
      {onForget && (
        <button type="button" onClick={onForget} aria-label={`Remove ${t.title}`} title="Remove" className="absolute right-3 top-3 flex size-7 items-center justify-center rounded-full text-foreground/35 opacity-0 transition-opacity hover:bg-foreground/[0.06] hover:text-foreground group-hover:opacity-100">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
  return (
    <div>
      <TraceBox initialTopic={traceTopic} onTraced={id => (setTraced(getSophiaThreads()), onThread(id))} />
      {traced.length > 0 && (
        <>
          <h3 className="mt-8 text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/45">Threads you asked Sophia to trace</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {traced.map(t =>
              card(t, () => {
                forgetSophiaThread(t.id);
                setTraced(getSophiaThreads());
              })
            )}
          </div>
        </>
      )}
      {themes.length > 0 && (
        <>
          <h3 className="mt-8 text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/45">Threads to walk</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">{themes.map(t => card(t))}</div>
        </>
      )}
    </div>
  );
}

const TRACE_IDEAS = ['water', 'the temple', 'the vine', 'fire', 'the city of God', 'the cup'];

/** Ask Sophia to trace any image or idea (she says so when it isn't a real thread) */
function TraceBox({ initialTopic, onTraced }: { initialTopic?: string | null; onTraced: (id: string) => void }) {
  const [topic, setTopic] = useState(initialTopic ?? '');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  /** It didn't work (no connection, too slow, Sophia busy): said kindly, with Try again */
  const [failed, setFailed] = useState<{ topic: string; message: string } | null>(null);
  const trace = async (t: string) => {
    const q = t.trim();
    if (!q || busy) return;
    setBusy(true);
    setNote(null);
    setFailed(null);
    try {
      const r = await traceThread(q);
      if ('thread' in r) onTraced(r.thread.id);
      else setNote(r.notFound);
    } catch (e) {
      setFailed({ topic: q, message: friendlyError(e, 'Sophia couldn’t trace that just now. Please try again.') });
    } finally {
      setBusy(false);
    }
  };
  // Sent here to trace something (e.g. from a Learn lesson): start right away, once
  const started = useRef(false);
  useEffect(() => {
    if (initialTopic && !started.current) {
      started.current = true;
      trace(initialTopic);
    }
  }, [initialTopic]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="rounded-3xl border border-border/30 bg-foreground/[0.03] px-5 py-5">
      <p className="flex items-center gap-2 font-serif text-xl text-foreground/90">
        <Sparkles className="h-4 w-4 text-foreground/55" /> Ask Sophia to trace a thread
      </p>
      <p className="mt-1 text-sm text-foreground/55">Name an image or idea and she’ll follow it through the Bible, checking every stop is a real verse. If it isn’t really there, she’ll say so.</p>
      <form
        className="mt-4 flex gap-2"
        onSubmit={e => {
          e.preventDefault();
          trace(topic);
        }}
      >
        <input
          value={topic}
          onChange={e => setTopic(e.target.value)}
          placeholder="e.g. the shepherd, bread, the mountain"
          maxLength={80}
          disabled={busy}
          className="min-w-0 flex-1 rounded-full border border-border/50 bg-transparent px-4 py-2 text-sm outline-none focus:border-foreground/40 disabled:opacity-60"
        />
        <button type="submit" disabled={busy || !topic.trim()} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {busy ? 'Tracing…' : 'Trace it'}
        </button>
      </form>
      {!busy && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {TRACE_IDEAS.map(i => (
            <button key={i} type="button" onClick={() => (setTopic(i), trace(i))} className="rounded-full border border-border/50 px-2.5 py-1 text-xs text-foreground/60 transition-colors hover:text-foreground">
              {i}
            </button>
          ))}
        </div>
      )}
      {busy && <p className="mt-3 text-xs text-foreground/50">Sophia is tracing “{topic}” and checking each passage. This takes about half a minute.</p>}
      {note && <p className="mt-3 rounded-2xl bg-foreground/[0.04] px-4 py-3 text-sm leading-relaxed text-foreground/75">{note}</p>}
      {failed && !busy && <TryAgainNote message={failed.message} onRetry={() => (setTopic(failed.topic), trace(failed.topic))} className="mt-3 rounded-2xl bg-foreground/[0.04] px-4" />}
    </section>
  );
}

// ============ Promises ============

const SOURCE_LABEL: Record<PromisePair['source'], string> = {
  nt: 'Made by the New Testament',
  traditional: 'A traditional Christian reading',
};

function PromisesTab({ preview, onOpen }: { preview: boolean } & Opener) {
  const [filter, setFilter] = useState<'all' | 'prophecy' | 'type'>('all');
  const items = visible(PROMISES, preview).filter(p => filter === 'all' || p.kind === filter);
  if (!visible(PROMISES, preview).length) return <Pending />;
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-4">
        {(
          [
            ['all', 'All'],
            ['prophecy', 'Promises & prophecies'],
            ['type', 'Pictures (types)'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`rounded-full px-3 py-1 text-xs border transition-colors ${filter === id ? 'border-foreground/50 text-foreground bg-foreground/[0.05]' : 'border-border/50 text-foreground/55 hover:text-foreground'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="text-xs text-foreground/50 mb-4 leading-relaxed max-w-2xl">
        Each link is marked by where it comes from: <strong className="font-medium text-foreground/70">made by the New Testament</strong> (the apostles or Jesus draw the connection) or{' '}
        <strong className="font-medium text-foreground/70">a traditional Christian reading</strong> (a long-standing interpretation the New Testament doesn’t state outright).
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map(p => (
          <Card key={p.id}>
            <div className="flex items-start justify-between gap-2">
              <p className="font-serif text-lg text-foreground/90 leading-snug">
                {p.title}
                {!p.reviewed && <DraftBadge />}
              </p>
            </div>
            <span
              className={`inline-block mt-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                p.source === 'nt' ? 'bg-hl-green/15 text-foreground/75' : 'bg-foreground/[0.06] text-foreground/60'
              }`}
            >
              {SOURCE_LABEL[p.source]}
            </span>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <RefChip label={p.ot.label} refTo={p.ot.ref} onOpen={onOpen} />
              <ArrowRight className="w-3.5 h-3.5 text-foreground/35" />
              {p.nt.map(n => (
                <RefChip key={n.label} label={n.label} refTo={n.ref} onOpen={onOpen} />
              ))}
            </div>
            <p className="text-sm text-foreground/70 leading-relaxed mt-2">{p.note}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ============ Repeated patterns ============

function RepeatedTab({ preview, onOpen }: { preview: boolean } & Opener) {
  const items = visible(REPEATED_PATTERNS, preview);
  if (!items.length) return <Pending />;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {items.map(p => (
        <Card key={p.id}>
          <p className="font-serif text-lg text-foreground/90 leading-snug">
            {p.title}
            {!p.reviewed && <DraftBadge />}
          </p>
          <p className="text-sm text-foreground/65 mt-1 leading-relaxed">{p.summary}</p>
          <ul className="mt-3 space-y-1">
            {p.instances.map(i => (
              <li key={i.label} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-foreground/75">{i.who}</span>
                <button type="button" onClick={() => onOpen(i.ref)} className="text-xs text-foreground/50 hover:text-foreground hover:underline whitespace-nowrap">
                  {i.label}
                </button>
              </li>
            ))}
          </ul>
          {p.caveat && <p className="mt-3 text-xs text-foreground/50 leading-relaxed border-l-2 border-border/50 pl-2.5">{p.caveat}</p>}
          <AboutGod>{p.aboutGod}</AboutGod>
        </Card>
      ))}
    </div>
  );
}

// ============ OT quotes in the NT ============

function QuotesTab({ onOpen }: Opener) {
  const [quotes, setQuotes] = useState<QuoteEntry[] | null>(null);
  const [book, setBook] = useState<string | null>('Isa');
  useEffect(() => {
    getQuotes().then(setQuotes);
  }, []);

  const { counts, topPassages } = useMemo(() => {
    const counts: Record<string, number> = {};
    const passages = new Map<string, { label: string; ref: BibleReference; n: number }>();
    for (const q of quotes ?? []) {
      const books = new Set(q.ot.map(o => stepCode(o.book)!));
      books.forEach(b => (counts[b] = (counts[b] ?? 0) + 1));
      for (const o of q.ot) {
        const p = passages.get(o.label) ?? { label: o.label, ref: o.ref, n: 0 };
        p.n++;
        passages.set(o.label, p);
      }
    }
    return { counts, topPassages: [...passages.values()].sort((a, b) => b.n - a.n).slice(0, 10) };
  }, [quotes]);

  if (!quotes) return <Loader2 className="w-5 h-5 animate-spin text-foreground/40" />;
  const selected = book ? quotes.filter(q => q.ot.some(o => stepCode(o.book) === book)) : [];
  const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);

  return (
    <div>
      <p className="text-sm text-foreground/65 mb-3">
        {quotes.length} New Testament verses quote or closely echo the Old Testament. Jesus and the apostles read the whole Old Testament as pointing to Him (Luke 24:27).
      </p>
      <BookBars counts={counts} selected={book} onSelect={setBook} unit="NT verses quote it" />
      <p className="text-xs text-foreground/45 mt-2">
        Most quoted: {ranked.map(([c, n]) => `${bookFromStep(c)} (${n})`).join(', ')}. Tap a bar to see the quotations.
      </p>

      <div className="grid gap-6 md:grid-cols-[1fr_15rem] mt-6">
        <div>
          {book && (
            <>
              <h4 className="text-sm font-medium text-foreground mb-2">
                {bookFromStep(book)} quoted in the New Testament · {selected.length}
              </h4>
              <ul className="space-y-1.5">
                {selected.map(q => (
                  <li key={q.ntLabel} className="flex flex-wrap items-center gap-1.5 text-sm">
                    <RefChip label={q.ntLabel} refTo={q.nt} onOpen={onOpen} />
                    <span className="text-foreground/35 text-xs">quotes</span>
                    {q.ot
                      .filter(o => stepCode(o.book) === book)
                      .map(o => (
                        <RefChip key={o.label} label={o.label} refTo={o.ref} onOpen={onOpen} />
                      ))}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div>
          <h4 className="text-sm font-medium text-foreground mb-2">Most-quoted passages</h4>
          <ol className="space-y-1">
            {topPassages.map(p => (
              <li key={p.label} className="flex justify-between text-sm">
                <button type="button" onClick={() => onOpen(p.ref)} className="text-foreground/75 hover:text-foreground hover:underline">
                  {p.label}
                </button>
                <span className="text-foreground/40 tabular-nums">{p.n}×</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

// ============ The promised line ============

function LineTab({ preview, onOpen }: { preview: boolean } & Opener) {
  const [line, setLine] = useState<LinePerson[] | null>(null);
  const [person, setPerson] = useState<string | null>(null);
  useEffect(() => {
    getLine().then(setLine);
  }, []);
  if (!line) return <Loader2 className="w-5 h-5 animate-spin text-foreground/40" />;
  const markers = visible(LINE_MARKERS, preview);
  const seen = new Set<string>();

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,22rem)]">
      <div>
        <p className="text-sm text-foreground/65 mb-4 leading-relaxed">
          {line.length} generations from Adam to Jesus. Through famine, slavery, exile and silence, God kept the family line alive — because He had promised. Tap a name for their profile.
        </p>
        <ol className="relative border-l border-border/50 ml-2">
          {line.map((p, i) => {
            // The first "Jacob" is the patriarch; markers attach to the first match only
            const marker = !seen.has(p.name) ? markers.find(m => m.name === p.name) : undefined;
            seen.add(p.name);
            return (
              <li key={`${p.id}-${i}`} className={`pl-5 relative ${marker ? 'py-2' : 'py-0.5'}`}>
                <span className={`absolute rounded-full ${marker ? '-left-[6px] top-3.5 w-3 h-3 bg-foreground' : '-left-[3.5px] top-2.5 w-[7px] h-[7px] bg-foreground/35'}`} />
                <button
                  type="button"
                  onClick={() => setPerson(p.id)}
                  className={`text-sm hover:underline ${person === p.id ? 'text-foreground font-medium' : marker ? 'text-foreground font-medium' : 'text-foreground/70'}`}
                >
                  {p.name}
                </button>
                {p.note === 'nephew' && <span className="ml-2 text-[11px] text-foreground/45">see note on Zerubbabel</span>}
                {marker && (
                  <div className="mt-1 rounded-lg bg-hl-green/10 px-2.5 py-1.5 max-w-md">
                    <p className="text-xs text-foreground/75 leading-relaxed">
                      {marker.promise} {!marker.reviewed && <DraftBadge />}
                    </p>
                    <button type="button" onClick={() => onOpen(marker.ref.ref)} className="text-[11px] text-foreground/55 hover:text-foreground hover:underline">
                      {marker.ref.label}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        <div className="mt-6 space-y-2">
          {LINE_NOTES.map((n, i) => (
            <p key={i} className="text-xs text-foreground/50 leading-relaxed border-l-2 border-border/50 pl-2.5">
              {n}
            </p>
          ))}
        </div>
      </div>
      <div className="lg:sticky lg:top-4 self-start">
        {person ? (
          <PersonCard id={person} onSelectPerson={setPerson} onGoTo={onOpen} onClose={() => setPerson(null)} />
        ) : (
          <Card>
            <p className="text-sm text-foreground/60 leading-relaxed">
              “When the fullness of time had come, God sent forth His Son, born of woman.” <span className="text-foreground/45">— Galatians 4:4</span>
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}

// ============ Places through the story ============

function PlacesTab({ preview, onOpen }: { preview: boolean } & Opener) {
  const [photos, setPhotos] = useState<Record<string, Photo>>({});
  useEffect(() => {
    getPlacePhotos().then(setPhotos);
  }, []);
  const items = visible(STORY_PLACES, preview);
  if (!items.length) return <Pending />;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {items.map(p => {
        const photo = photos[p.placeId];
        return (
          <article key={p.id} className="rounded-2xl border border-border/30 overflow-hidden">
            {photo && <PhotoThumb photo={photo} className="rounded-none" aspect="aspect-[16/9]" />}
            <div className="px-4 py-3.5">
              <p className="font-serif text-lg text-foreground/90">
                {p.name}
                {!p.reviewed && <DraftBadge />}
              </p>
              <p className="text-sm text-foreground/65 mt-1 leading-relaxed">{p.summary}</p>
              <ol className="mt-3 space-y-1">
                {p.moments.map(m => (
                  <li key={m.label} className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-foreground/75">{m.what}</span>
                    <button type="button" onClick={() => onOpen(m.ref)} className="text-xs text-foreground/50 hover:text-foreground hover:underline whitespace-nowrap">
                      {m.label}
                    </button>
                  </li>
                ))}
              </ol>
              <AboutGod>{p.aboutGod}</AboutGod>
              <StepIntoMoment placeId={p.placeId} label="Step into it in TimeWalk" className="mt-3 text-xs text-foreground/60 hover:text-foreground" />
              {photo && <PhotoCredit photo={photo} className="mt-2" />}
            </div>
          </article>
        );
      })}
    </div>
  );
}

// ============ Covenants ============

function CovenantsTab({ preview, onOpen }: { preview: boolean } & Opener) {
  const items = visible(COVENANTS, preview);
  if (!items.length) return <Pending />;
  return (
    <div>
      <ol className="relative border-l border-border/50 ml-2 space-y-5">
        {items.map((c, i) => (
          <li key={c.id} className="pl-6 relative">
            <span className="absolute -left-[11px] top-0.5 w-[22px] h-[22px] rounded-full bg-background border border-foreground/40 text-[11px] flex items-center justify-center text-foreground/70">{i + 1}</span>
            <Card>
              <p className="font-serif text-lg text-foreground/90">
                {c.name}
                {!c.reviewed && <DraftBadge />}
              </p>
              <p className="text-xs text-foreground/50 mt-0.5">
                With {c.with} ·{' '}
                <button type="button" onClick={() => onOpen(c.ref.ref)} className="hover:text-foreground hover:underline">
                  {c.ref.label}
                </button>
              </p>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[6rem_1fr]">
                <dt className="text-foreground/45">Promise</dt>
                <dd className="text-foreground/80 leading-relaxed">{c.promise}</dd>
                <dt className="text-foreground/45">Sign</dt>
                <dd className="text-foreground/80">{c.sign}</dd>
                <dt className="text-foreground/45">In Christ</dt>
                <dd className="text-foreground/80 leading-relaxed">
                  {c.fulfillment}
                  <span className="ml-1.5 inline-flex flex-wrap gap-1 align-middle">
                    {c.fulfillmentRefs.map(f => (
                      <RefChip key={f.label} label={f.label} refTo={f.ref} onOpen={onOpen} />
                    ))}
                  </span>
                </dd>
              </dl>
            </Card>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-xs text-foreground/50 leading-relaxed border-l-2 border-border/50 pl-2.5 max-w-2xl">{COVENANT_CAVEAT}</p>
    </div>
  );
}

// ============ Names of God ============

function NamesTab({ preview, onOpen }: { preview: boolean } & Opener) {
  const items = visible(NAMES_OF_GOD, preview);
  const [open, setOpen] = useState<string | null>(null);
  if (!items.length) return <Pending />;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map(n => (
        <Card key={n.id} className={open === n.id ? 'sm:col-span-2' : ''}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-serif text-lg text-foreground/90">
              {n.name}
              {!n.reviewed && <DraftBadge />}
            </p>
            <span className="font-serif text-lg text-foreground/60" dir="auto">
              {n.original}
            </span>
          </div>
          <p className="text-sm text-foreground/70 italic">{n.meaning}</p>
          <p className="text-sm text-foreground/65 mt-2 leading-relaxed">{n.context}</p>
          <div className="mt-2 flex items-center gap-2">
            <RefChip label={n.firstRef.label} refTo={n.firstRef.ref} onOpen={onOpen} />
            <button type="button" onClick={() => setOpen(open === n.id ? null : n.id)} className="text-xs text-foreground/50 hover:text-foreground">
              {open === n.id ? 'Hide word study' : `Word study · ${displayStrong(n.strong)}`}
            </button>
          </div>
          <AboutGod>{n.aboutGod}</AboutGod>
          {open === n.id && (
            <div className="mt-3">
              <LexiconCard strong={n.strong} onGoTo={onOpen} onClose={() => setOpen(null)} />
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

// ============ Word threads ============

interface WordChoice {
  strong: string;
  label: string;
  sub: string;
}

function WordsTab({ onOpen }: Opener) {
  const [choice, setChoice] = useState<WordChoice>(() => {
    const k = KEY_WORDS[0];
    return { strong: k.occurrenceStrong ?? k.strong, label: `${k.original} · ${k.translit}`, sub: k.english };
  });
  const [occ, setOcc] = useState<Occurrences | null>(null);
  const [book, setBook] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<LexiconHit[]>([]);

  useEffect(() => {
    let cancelled = false;
    setOcc(null);
    setBook(null);
    getOccurrences(choice.strong).then(o => !cancelled && setOcc(o));
    return () => {
      cancelled = true;
    };
  }, [choice.strong]);

  useEffect(() => {
    if (query.trim().length < 2) return setHits([]);
    let cancelled = false;
    searchLexicon(query, 10).then(h => !cancelled && setHits(h));
    return () => {
      cancelled = true;
    };
  }, [query]);

  const refsInBook = occ && book ? occ.refs.filter(r => stepCode(r.book) === book) : [];
  const truncated = occ ? occ.refs.length < occ.count : false;

  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {KEY_WORDS.slice(0, 18).map(k => {
          const s = k.occurrenceStrong ?? k.strong;
          return (
            <button
              key={k.id}
              type="button"
              onClick={() => setChoice({ strong: s, label: `${k.original} · ${k.translit}`, sub: k.english })}
              className={`rounded-full px-2.5 py-1 text-xs border transition-colors ${choice.strong === s ? 'border-foreground/50 text-foreground bg-foreground/[0.05]' : 'border-border/50 text-foreground/60 hover:text-foreground'}`}
            >
              {k.translit}
            </button>
          );
        })}
      </div>
      <div className="relative max-w-sm mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/35" />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Or search any word (e.g. grace, shalom, G26)…"
          className="w-full rounded-full border border-border/50 bg-transparent pl-9 pr-3 py-2 text-sm outline-none focus:border-foreground/40"
        />
        {hits.length > 0 && (
          <ul className="absolute z-10 mt-1 w-full rounded-xl border border-border/40 bg-popover shadow-lg py-1 max-h-72 overflow-auto">
            {hits.map(h => (
              <li key={h.strong}>
                <button
                  type="button"
                  onClick={() => {
                    setChoice({ strong: h.strong, label: `${h.lemma} · ${formatTranslit(h.translit)}`, sub: h.gloss });
                    setQuery('');
                  }}
                  className="w-full text-left px-3 py-1.5 text-sm hover:bg-foreground/[0.05]"
                >
                  <span className="font-serif">{h.lemma}</span> <span className="text-foreground/60">{formatTranslit(h.translit)}</span>{' '}
                  <span className="text-foreground/45 text-xs">{h.gloss}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <h3 className="font-serif text-xl text-foreground/90">{choice.label}</h3>
      <p className="text-sm text-foreground/55 mb-4">
        {choice.sub} · {displayStrong(choice.strong)}
        {occ && ` · in ${occ.count} verses`}
      </p>
      {!occ ? (
        <Loader2 className="w-5 h-5 animate-spin text-foreground/40" />
      ) : (
        <>
          <BookBars counts={occ.byBook} selected={book} onSelect={setBook} />
          <p className="text-xs text-foreground/45 mt-2">Tap a book to see where the word appears.</p>
          {book && (
            <div className="mt-4">
              <h4 className="text-sm font-medium text-foreground mb-2">
                {bookFromStep(book)} · {occ.byBook[book] ?? 0} verses
              </h4>
              <div className="flex flex-wrap gap-1">
                {refsInBook.map(r => (
                  <RefChip key={`${r.chapter}:${r.verse}`} label={`${r.chapter}:${r.verse}`} refTo={r} onOpen={onOpen} />
                ))}
              </div>
              {truncated && refsInBook.length < (occ.byBook[book] ?? 0) && (
                <p className="text-xs text-foreground/45 mt-2">Showing the verses within the first 400 occurrences.</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
