// ============ The daily check-in ============
//
// A full moment before Home, once a day, skippable: "How is your heart today?" (move a light across
// an inner weather) and "How are you feeling about God today?" (place your star near or far from His
// light). Then Sophia says a word back, they can add a sentence, and the day is shaped by it.

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { TYPE } from '@/components/home/homeTheme';
import { CrisisModal } from '@/components/chat/CrisisModal';
import { GOD_WORDS, HEART_AREAS, HEART_WORDS, nearest, saveCheckIn, shapeOf, skipToday, sophiaReply, type GodWord, type HeartWord } from '@/lib/checkin/checkin';

const NoiseOrb = lazy(() => import('@/components/NoiseOrb'));
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

function useFieldSize() {
  const get = () => ({ w: Math.min(640, window.innerWidth - 64), h: Math.min(380, Math.max(260, window.innerHeight * 0.42)) });
  const [s, set] = useState(get);
  useEffect(() => {
    const on = () => set(get());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return s;
}

export function DailyCheckIn({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<'heart' | 'god' | 'done'>('heart');
  const [heart, setHeart] = useState({ x: 0, y: 0 });
  const [god, setGod] = useState({ x: 0, y: 0.62 });
  const [note, setNote] = useState('');
  const [crisis, setCrisis] = useState(false);

  const heartNear = nearest(HEART_WORDS, heart.x, heart.y, 5);
  const godNear = nearest(GOD_WORDS, god.x, god.y, 5);
  const heartPick = heartNear[0];
  const godPick = godNear[0];
  const shape = shapeOf({ date: '', at: '', heart: { id: heartPick.id, ...heart }, god: { id: godPick.id, ...god } });

  const finish = () => {
    saveCheckIn({ heart: { id: heartPick.id, ...heart }, god: { id: godPick.id, ...god }, ...(note.trim() ? { note: note.trim().slice(0, 500) } : {}) });
    onDone();
  };
  const skip = () => {
    skipToday();
    onDone();
  };
  // Escape skips for today (unless the crisis dialog is open)
  const downOutside = useRef(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !crisis && skip();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return createPortal(
    // A dialog over a dimmed Home: Escape or a click outside skips for today
    <div
      className="dark fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 text-white backdrop-blur-[3px]"
      onPointerDown={e => (downOutside.current = e.target === e.currentTarget)}
      onClick={e => {
        if (downOutside.current && e.target === e.currentTarget) skip();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Daily check-in"
        className="flex max-h-[94vh] w-full max-w-[720px] flex-col items-center overflow-y-auto rounded-[28px] border border-white/12 px-6 pb-7 pt-5 shadow-[0_30px_90px_rgba(0,0,0,0.5)] max-sm:px-4"
        style={{ background: 'radial-gradient(ellipse at 50% 0%, #2f2a3d 0%, #1b1726 55%, #15121e 100%)' }}
      >
        <header className="flex w-full items-center justify-between">
          <p className={`${TYPE.label} text-white/65`}>{step === 'heart' ? '1 of 2' : step === 'god' ? '2 of 2' : 'Today'}</p>
          {step !== 'done' && (
            <button type="button" onClick={skip} className={`rounded-full bg-white/10 px-3.5 py-1.5 text-white/80 hover:bg-white/15 ${TYPE.small}`}>
              Skip for today
            </button>
          )}
        </header>

        <AnimatePresence mode="wait">
          {step === 'heart' && (
            <motion.section key="heart" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex w-full flex-col items-center">
              <Prompt kicker="Before we begin" title="How is your heart today?" hint="Move the light to where you are." />
              <HeartField pos={heart} onMove={setHeart} words={heartNear} pick={heartPick} />
              <Choice word={heartPick.word} meaning={heartPick.meaning} colour={HEART_AREAS[heartPick.area].colour} action="Next" onGo={() => setStep('god')} />
            </motion.section>
          )}

          {step === 'god' && (
            <motion.section key="god" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex w-full flex-col items-center">
              <Prompt kicker={`Your heart: ${heartPick.word}`} title="How are you feeling about God today?" hint="Place your star where you are with Him." />
              <GodField pos={god} onMove={setGod} words={godNear} pick={godPick} />
              <Choice word={godPick.word} meaning={godPick.meaning} colour="#f3e6b8" action="Next" onGo={() => setStep('done')} back={() => setStep('heart')} />
            </motion.section>
          )}

          {step === 'done' && shape && (
            <motion.section key="done" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 flex w-full max-w-[560px] flex-col items-center text-center">
              <Suspense fallback={<div className="size-20 rounded-full bg-white/10" />}>
                <NoiseOrb size={80} preset="white" noiseIntensity={0.35} speed={0.7} />
              </Suspense>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <span className={`flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 ${TYPE.small}`}>
                  <span className="size-2.5 rounded-full" style={{ background: HEART_AREAS[shape.heart.area].colour }} /> Your heart: {shape.heart.word}
                </span>
                <span className={`flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 ${TYPE.small}`}>
                  <span className="size-2.5 rounded-full bg-[#f3e6b8]" /> With God: {shape.god.word}
                </span>
              </div>
              <p className="mt-6 font-playfair text-[26px] leading-snug">{sophiaReply(shape)}</p>
              {shape.care && (
                <p className={`${TYPE.body} mt-4 text-white/80`}>
                  If it feels like too much, you don’t have to carry it alone.{' '}
                  <button type="button" onClick={() => setCrisis(true)} className="font-medium text-white underline underline-offset-4">
                    Talk to someone now
                  </button>
                </p>
              )}
              <label className="mt-7 w-full text-left">
                <span className={`${TYPE.small} text-white/65`}>Anything you’d like to add? (Just for you and Sophia.)</span>
                <textarea
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  rows={2}
                  placeholder="Today…"
                  className={`mt-1.5 w-full resize-none rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-white outline-none placeholder:text-white/35 focus:border-white/35 ${TYPE.bodyL}`}
                />
              </label>
              <button type="button" onClick={finish} className={`mt-5 flex h-11 items-center gap-2 rounded-[22px] bg-white px-6 font-medium text-[#111] hover:opacity-90 ${TYPE.body}`}>
                Begin my day <ArrowRight className="size-4" />
              </button>
              <button type="button" onClick={() => setStep('god')} className={`mt-3 text-white/55 underline-offset-4 hover:text-white hover:underline ${TYPE.small}`}>
                Change my answers
              </button>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
      <CrisisModal open={crisis} onOpenChange={setCrisis} level="low" />
    </div>,
    document.body
  );
}

function Prompt({ kicker, title, hint }: { kicker: string; title: string; hint: string }) {
  return (
    <div className="mt-3 text-center">
      <p className={`${TYPE.label} text-white/60`}>{kicker}</p>
      <h1 className={`${TYPE.title} mt-2 sm:text-[34px]`}>{title}</h1>
      <p className={`${TYPE.body} mt-2 text-white/65`}>{hint}</p>
    </div>
  );
}

/** The word under the light, what it means, and on */
function Choice({ word, meaning, colour, action, onGo, back }: { word: string; meaning: string; colour: string; action: string; onGo: () => void; back?: () => void }) {
  return (
    <div className="mt-5 flex w-full max-w-[640px] items-center gap-4 rounded-[26px] border border-white/12 bg-white/[0.07] py-3 pl-6 pr-3">
      <div className="min-w-0 flex-1" aria-live="polite">
        <p className="font-playfair text-[22px] leading-tight" style={{ color: colour }}>
          {word}
        </p>
        <p className={`${TYPE.body} text-white/75`}>{meaning}</p>
      </div>
      {back && (
        <button type="button" onClick={back} className={`shrink-0 text-white/55 hover:text-white ${TYPE.small}`}>
          Back
        </button>
      )}
      <button type="button" onClick={onGo} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-[#111] hover:opacity-90" aria-label={action}>
        <ArrowRight className="size-5" />
      </button>
    </div>
  );
}

/** Drag (or arrow keys) to move a point around a field from -1…1 in both directions */
function useDrag(onMove: (p: { x: number; y: number }) => void, flipY: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const down = useRef(false);
  const at = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const x = clamp(((e.clientX - r.left) / r.width) * 2 - 1);
    const y = clamp(((e.clientY - r.top) / r.height) * 2 - 1);
    onMove({ x, y: flipY ? -y : y });
  };
  return {
    ref,
    handlers: {
      onPointerDown: (e: React.PointerEvent) => {
        down.current = true;
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        at(e);
      },
      onPointerMove: (e: React.PointerEvent) => down.current && at(e),
      onPointerUp: () => (down.current = false),
    },
  };
}

function keys(pos: { x: number; y: number }, onMove: (p: { x: number; y: number }) => void, flipY: boolean) {
  return (e: React.KeyboardEvent) => {
    const d = 0.1;
    const up = flipY ? d : -d;
    const m: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, up], ArrowDown: [0, -up] };
    const v = m[e.key];
    if (!v) return;
    e.preventDefault();
    onMove({ x: clamp(pos.x + v[0]), y: clamp(pos.y + v[1]) });
  };
}

/** The inner weather: storm (top left), bright (top right), rain (bottom left), still water (bottom right) */
function HeartField({ pos, onMove, words, pick }: { pos: { x: number; y: number }; onMove: (p: { x: number; y: number }) => void; words: HeartWord[]; pick: HeartWord }) {
  const { w, h } = useFieldSize();
  const { ref, handlers } = useDrag(onMove, true);
  const px = (x: number) => ((x + 1) / 2) * w;
  const py = (y: number) => ((1 - y) / 2) * h;
  const a = HEART_AREAS;
  return (
    <div
      ref={ref}
      {...handlers}
      tabIndex={0}
      onKeyDown={keys(pos, onMove, true)}
      role="slider"
      aria-label="Your heart today"
      aria-valuetext={pick.word}
      className="relative mt-6 cursor-pointer touch-none select-none overflow-hidden rounded-[32px] outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      style={{
        width: w,
        height: h,
        background: `radial-gradient(circle at 0% 0%, ${a.storm.colour}cc, transparent 62%), radial-gradient(circle at 100% 0%, ${a.bright.colour}cc, transparent 62%), radial-gradient(circle at 0% 100%, ${a.rain.colour}cc, transparent 62%), radial-gradient(circle at 100% 100%, ${a.still.colour}cc, transparent 62%), #2a2433`,
      }}
    >
      <Edge label="More energy" className="left-1/2 top-3 -translate-x-1/2" />
      <Edge label="Less energy" className="bottom-3 left-1/2 -translate-x-1/2" />
      <Edge label="Heavy" className="left-3 top-1/2 -translate-y-1/2" />
      <Edge label="Light" className="right-3 top-1/2 -translate-y-1/2" />
      <Words words={words} pick={pick.id} px={px} py={py} onPick={wd => onMove({ x: wd.x, y: wd.y })} />
      <motion.span
        className="pointer-events-none absolute -ml-5 -mt-5 size-10 rounded-full"
        animate={{ left: px(pos.x), top: py(pos.y) }}
        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        style={{ background: 'radial-gradient(circle, #ffffff, #fff4dc 45%, rgba(255,244,220,0))', boxShadow: '0 0 40px 14px rgba(255,248,230,0.45)' }}
      />
    </div>
  );
}

/** You and God: His light in the centre, your star placed near or far, settled (left) or wrestling (right) */
function GodField({ pos, onMove, words, pick }: { pos: { x: number; y: number }; onMove: (p: { x: number; y: number }) => void; words: GodWord[]; pick: GodWord }) {
  const { w, h } = useFieldSize();
  const { ref, handlers } = useDrag(onMove, false);
  const px = (x: number) => ((x + 1) / 2) * w;
  const py = (y: number) => ((y + 1) / 2) * h;
  return (
    <div
      ref={ref}
      {...handlers}
      tabIndex={0}
      onKeyDown={keys(pos, onMove, false)}
      role="slider"
      aria-label="Where you are with God today"
      aria-valuetext={pick.word}
      className="relative mt-6 cursor-pointer touch-none select-none overflow-hidden rounded-[32px] outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      style={{ width: w, height: h, background: 'radial-gradient(ellipse at 50% 50%, #3a3350 0%, #1d1a2c 55%, #110f1c 100%)' }}
    >
      {/* Faint stars */}
      {Array.from({ length: 40 }, (_, i) => (
        <span key={i} className="pointer-events-none absolute rounded-full bg-white" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 61 + 13) % 100}%`, width: 1.5, height: 1.5, opacity: 0.35 }} />
      ))}
      {/* Near and far */}
      {[0.4, 0.78].map((r, i) => (
        <span key={r} className="pointer-events-none absolute rounded-[50%] border border-dashed border-white/15" style={{ left: px(-r), top: py(-r), width: px(r) - px(-r), height: py(r) - py(-r) }}>
          <span className={`absolute -top-2.5 left-1/2 -translate-x-1/2 bg-[#1d1a2c] px-1.5 ${TYPE.label} text-white/40`}>{i === 0 ? 'Close' : 'Far'}</span>
        </span>
      ))}
      <Edge label="Settled" className="bottom-3 left-4" />
      <Edge label="Wrestling" className="bottom-3 right-4" />
      {/* His light */}
      <span className="pointer-events-none absolute left-1/2 top-1/2 -ml-6 -mt-6 size-12 rounded-full" style={{ background: 'radial-gradient(circle, #fffdf3, #f6e7b4 40%, rgba(246,231,180,0))', boxShadow: '0 0 70px 26px rgba(246,231,180,0.35)' }} aria-hidden />
      <Words words={words} pick={pick.id} px={px} py={py} onPick={wd => onMove({ x: wd.x, y: wd.y })} />
      {/* Your star */}
      <motion.span
        className="pointer-events-none absolute -ml-4 -mt-4 flex size-8 items-center justify-center"
        animate={{ left: px(pos.x), top: py(pos.y) }}
        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
      >
        <svg viewBox="0 0 24 24" className="size-8 drop-shadow-[0_0_12px_rgba(255,255,255,0.8)]" aria-hidden>
          <path d="M12 2l2.6 6.9L22 9.3l-5.6 4.8L18.2 22 12 18l-6.2 4 1.8-7.9L2 9.3l7.4-.4z" fill="#ffffff" />
        </svg>
      </motion.span>
    </div>
  );
}

function Edge({ label, className }: { label: string; className: string }) {
  return <span className={`pointer-events-none absolute ${className} ${TYPE.label} text-white/60`}>{label}</span>;
}

/** The words nearest the light, where they live on the field; the nearest is the one chosen */
function Words<T extends { id: string; word: string; x: number; y: number }>({ words, pick, px, py, onPick }: { words: T[]; pick: string; px: (x: number) => number; py: (y: number) => number; onPick: (w: T) => void }) {
  return (
    <AnimatePresence>
      {words.map(wd => (
        <motion.button
          key={wd.id}
          type="button"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: wd.id === pick ? 1 : 0.7, scale: wd.id === pick ? 1.08 : 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.25 }}
          onPointerDown={e => e.stopPropagation()}
          onClick={() => onPick(wd)}
          className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-3 py-1 font-medium ${TYPE.body} ${wd.id === pick ? 'bg-white text-[#1b1520] shadow-lg' : 'bg-black/30 text-white backdrop-blur-sm'}`}
          // Kept inside the field, clear of its edge labels
          style={{ left: Math.min(Math.max(px(wd.x), 70), px(1) - 70), top: Math.min(Math.max(py(wd.y), 40), Math.max(py(1), py(-1)) - 40) }}
        >
          {wd.word}
        </motion.button>
      ))}
    </AnimatePresence>
  );
}
