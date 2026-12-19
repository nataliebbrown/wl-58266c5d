import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { fetchPassage } from '@/lib/bibleApi';
import { stepCode } from '@/lib/originalLanguage';
import { getArcs, type ArcData } from '@/lib/patterns/data';
import { ArcCanvas } from './ArcCanvas';

const W = 1000;
const H = 300;
const BASE = 280;

/**
 * The first visit: every connection draws itself in, then one promise is followed across
 * the Bible. The link is one the New Testament makes itself (Paul, in Galatians 3:16),
 * so it's shown to everyone (it isn't one of the drafts waiting for review).
 */
const FROM = { book: 'Genesis', chapter: 22, verse: 18, label: 'Genesis 22:18', who: 'God’s promise to Abraham' };
const TO = { book: 'Galatians', chapter: 3, verse: 16, label: 'Galatians 3:16', who: 'Paul, about two thousand years later' };
// Shown if the verses can't be fetched (Berean Standard Bible)
const FALLBACK = {
  from: 'And through your offspring all nations of the earth will be blessed, because you have obeyed My voice.',
  to: 'The promises were spoken to Abraham and to his seed. The Scripture does not say, “and to seeds,” meaning many, but “and to your seed,” meaning One, who is Christ.',
};

/** When each caption appears (ms after the arcs load) */
const STEPS = [0, 3200, 7000, 11500];

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function StoryIntro({ onDone }: { onDone: () => void }) {
  const [data, setData] = useState<ArcData | null | undefined>(undefined);
  const [step, setStep] = useState(() => (reducedMotion() ? STEPS.length - 1 : 0));
  const [verses, setVerses] = useState(FALLBACK);

  useEffect(() => {
    getArcs().then(setData);
    const verse = (r: typeof FROM) =>
      fetchPassage({ book: r.book, chapter: r.chapter, verse: r.verse }, { translation: 'BSB' })
        .then(p => p.verses.find(v => v.number === r.verse)?.text.trim())
        .catch(() => undefined);
    Promise.all([verse(FROM), verse(TO)]).then(([from, to]) => setVerses(v => ({ from: from || v.from, to: to || v.to })));
  }, []);

  // Every connection sweeps in from Genesis to Revelation (drawn on a canvas, frame by frame)
  const [reveal, setReveal] = useState(() => (reducedMotion() ? 1 : 0));
  useEffect(() => {
    if (!data || reducedMotion()) return setReveal(1);
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 2200);
      setReveal(1 - Math.pow(1 - t, 2));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [data]);

  // The story plays on its own once the arcs are there
  useEffect(() => {
    if (!data || reducedMotion()) return;
    const timers = STEPS.slice(1).map((ms, i) => window.setTimeout(() => setStep(s => Math.max(s, i + 1)), ms));
    return () => timers.forEach(clearTimeout);
  }, [data]);

  const geo = useMemo(() => {
    if (!data) return null;
    const n = data.chapters.length;
    const x = (i: number) => (i / (n - 1)) * W;
    const maxW = Math.max(...data.links.map(l => l[2]));
    const arcs = data.links.map(([a, b, w]) => {
      const x1 = x(Math.min(a, b));
      const rx = (x(Math.max(a, b)) - x1) / 2;
      return { x1, rx, ry: Math.min(BASE - 6, rx * 0.55), w: w / maxW };
    });
    const at = (book: string, chapter: number) => {
      const b = data.books.indexOf(stepCode(book) ?? '');
      const i = data.chapters.findIndex(([bi, c]) => bi === b && c === chapter);
      return x(Math.max(0, i));
    };
    const fx = at(FROM.book, FROM.chapter);
    const tx = at(TO.book, TO.chapter);
    const rx = (tx - fx) / 2;
    const promise = `M${fx.toFixed(1)} ${BASE}A${rx.toFixed(1)} ${Math.min(BASE - 6, rx * 0.55).toFixed(1)} 0 0 1 ${tx.toFixed(1)} ${BASE}`;
    return { arcs, fx, tx, promise, nt: at('Matthew', 1) };
  }, [data]);

  const captions = [
    {
      eyebrow: 'Every connection',
      body: `Each line joins two chapters of the Bible that readers link together. Here are ${data?.links.length.toLocaleString() ?? 'thousands'} of them, from Genesis to Revelation.`,
    },
    { eyebrow: `${FROM.label} · ${FROM.who}`, quote: verses.from },
    { eyebrow: `${TO.label} · ${TO.who}`, quote: verses.to },
    { eyebrow: 'One story', body: 'A promise made to Abraham, read by Paul as being about Christ. The whole Bible holds together like this. Pick a way in and follow it.' },
  ];
  const c = captions[step];

  return (
    <section className="module-wash relative overflow-hidden rounded-3xl border border-border/30 bg-card/40 px-4 pb-6 pt-5 sm:px-6" aria-label="How the Bible holds together">
      <style>{`@keyframes wl-arc-in{from{opacity:0}to{opacity:1}} @keyframes wl-promise{from{stroke-dashoffset:1}to{stroke-dashoffset:0}} @keyframes wl-glow{0%,100%{opacity:.25}50%{opacity:.6}}`}</style>
      <button type="button" onClick={onDone} className="absolute right-4 top-4 z-10 rounded-full px-3 py-1 text-xs text-foreground/50 transition-colors hover:bg-foreground/[0.06] hover:text-foreground">
        {step === STEPS.length - 1 ? 'Close' : 'Skip'}
      </button>

      <div>
        <div className="relative">
          {/* Every connection, on one canvas; it steps back once the promise is followed */}
          {geo ? (
            <div className="text-foreground transition-opacity duration-1000 ease-out" style={{ opacity: step >= 1 ? 0.2 : 1 }}>
              <ArcCanvas arcs={geo.arcs} W={W} H={H} base={BASE} reveal={reveal} styleFor={i => ({ alpha: 0.07 + geo.arcs[i].w * 0.3, width: 0.55 })} />
            </div>
          ) : (
            <div style={{ aspectRatio: `${W} / ${H}` }} />
          )}
          {/* The line, the promise and where Paul says it leads (a few shapes, drawn over the canvas) */}
          <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" role="img" aria-label="Arcs joining connected chapters of the Bible">
            {geo && (
              <>
                <rect x={0} y={BASE + 2} width={geo.nt - 2} height={8} rx={2} className="fill-foreground/25" />
                <rect x={geo.nt + 2} y={BASE + 2} width={W - geo.nt - 2} height={8} rx={2} className="fill-foreground/40" />
                {step >= 1 && (
                  <g>
                    <circle cx={geo.fx} cy={BASE} r={16} className="fill-foreground" style={{ animation: 'wl-glow 2.4s ease-in-out infinite' }} />
                    <circle cx={geo.fx} cy={BASE} r={5} className="fill-foreground" />
                  </g>
                )}
                {step >= 2 && (
                  <g>
                    <path d={geo.promise} fill="none" pathLength={1} strokeDasharray={1} className="stroke-foreground" strokeWidth={2.4} strokeLinecap="round" style={{ animation: reducedMotion() ? undefined : 'wl-promise 2.2s ease-in-out both' }} />
                    <circle cx={geo.tx} cy={BASE} r={5} className="fill-foreground" style={{ opacity: 0, animation: 'wl-arc-in .4s ease-out 2s forwards' }} />
                  </g>
                )}
              </>
            )}
          </svg>
        </div>
        <div>
          <div className="relative mt-1 h-4 text-[10px] uppercase tracking-[0.14em] text-foreground/40">
            <span className="absolute left-0">Genesis</span>
            <span className="absolute right-0">Revelation</span>
          </div>
        </div>
      </div>

      {/* The caption for this moment */}
      <div key={step} className="mx-auto mt-5 min-h-[132px] max-w-2xl text-center animate-in fade-in slide-in-from-bottom-1 duration-700">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/50">{c.eyebrow}</p>
        {c.quote ? (
          <p className="mt-3 font-scripture text-xl leading-relaxed text-foreground/90">{c.quote}</p>
        ) : (
          <p className="mt-3 text-lg leading-relaxed text-foreground/80">{c.body}</p>
        )}
        {step === STEPS.length - 1 && (
          <button type="button" onClick={onDone} className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-opacity hover:opacity-90">
            Start exploring <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Where the story is up to */}
      <div className="mt-3 flex justify-center" role="group" aria-label="Story parts">
        {STEPS.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setStep(i)}
            aria-label={`Show part ${i + 1} of ${STEPS.length}`}
            aria-current={i === step ? 'step' : undefined}
            className="flex h-6 items-center rounded-full px-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className={`block h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-foreground/70' : 'w-1.5 bg-foreground/25'}`} />
          </button>
        ))}
      </div>
    </section>
  );
}
