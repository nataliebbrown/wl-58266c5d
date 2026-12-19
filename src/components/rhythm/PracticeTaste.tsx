// ============ Doing a practice, in place ============
//
// Used by "Build a daily rhythm" (the clock face): a taste of each practice that they can do right
// there, and the pieces the panels are made of. (usePracticeRunner opens the full players.)

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { TYPE } from '@/components/home/homeTheme';
import { logActivity } from '@/lib/activityLog';
import { addToReadingHistory, fetchPassage, type BiblePassage } from '@/lib/bibleApi';
import { getGuidedPractice } from '@/lib/today/guided';
import type { Practice } from '@/lib/today/practices';
import { breathTarget, todaysReading } from '@/lib/today/practiceContent';
import { markChapterRead } from '@/lib/today/readChapter';
import { TASTES } from '@/lib/today/rhythmStart';

export function Panel({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <motion.section
      data-panel
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.45, ease: [0.2, 0, 0.1, 1] }}
      className={`pointer-events-auto w-full ${wide ? 'max-w-[640px]' : 'max-w-[540px]'} select-text rounded-[28px] border border-white/15 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.35)] sm:p-7`}
      style={{ background: 'rgba(12,14,28,0.55)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }}
    >
      {children}
    </motion.section>
  );
}

export function SophiaLine({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="size-7 shrink-0 rounded-full" style={{ background: 'radial-gradient(circle at 35% 35%, #fff6ee, #e9cfc4 55%, #b9b0a0)', boxShadow: '0 0 18px rgba(255,235,220,0.45)' }} aria-hidden />
      <p className={`${TYPE.heading}`}>{children}</p>
    </div>
  );
}

export function PrimaryButton({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex h-11 items-center gap-2 rounded-[22px] bg-white px-6 font-medium text-[#111] transition-opacity hover:opacity-90 disabled:opacity-40 ${TYPE.body}`}
    >
      {children}
    </button>
  );
}

// ================================================================
// A taste of each practice, and doing it here

export function TasteFor({ practice, onBegin, onDone, onGift, hideLabel }: { practice: Practice; onBegin: () => void; onDone: () => void; onGift?: (text: string) => void; hideLabel?: boolean }) {
  if (practice.id === 'scripture') return <ReadTaste onDone={onDone} hideLabel={hideLabel} />;
  if (practice.id === 'gratitude') return <GratitudeTaste onDone={onDone} onGuided={onBegin} onGift={onGift} />;
  if (practice.id === 'meditate') return <BreathTaste onBegin={onBegin} />;
  if (practice.kind === 'guided') return <MovementsTaste id={practice.id} onBegin={onBegin} />;
  if (practice.kind === 'check') return <CommitTaste id={practice.id} onBegin={onBegin} />;
  return (
    <div className="mt-5">
      <PrimaryButton onClick={onBegin}>
        {TASTES[practice.id]?.begin} <ArrowRight className="size-4" />
      </PrimaryButton>
    </div>
  );
}

/** Prayer and the Examen: their movements appear one by one */
function MovementsTaste({ id, onBegin }: { id: string; onBegin: () => void }) {
  const g = getGuidedPractice(id);
  return (
    <div className="mt-5">
      <ol className="flex flex-col gap-2">
        {g?.steps.slice(0, 5).map((s, i) => (
          <motion.li key={s.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.35, duration: 0.5 }} className="flex gap-3">
            <span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-white/30 text-[11px] text-white/70`}>{i + 1}</span>
            <span className={`${TYPE.body} text-white/85`}>
              <span className="font-medium text-white">{s.title}.</span> {s.prompt}
            </span>
          </motion.li>
        ))}
      </ol>
      <div className="mt-5">
        <PrimaryButton onClick={onBegin}>
          {TASTES[id]?.begin} <ArrowRight className="size-4" />
        </PrimaryButton>
      </div>
    </div>
  );
}

/** Meditate: one slow breath with today's verse, before the full session */
function BreathTaste({ onBegin }: { onBegin: () => void }) {
  const target = useMemo(() => breathTarget(), []);
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  useEffect(() => {
    const id = window.setInterval(() => setPhase(p => (p === 'in' ? 'out' : 'in')), 4500);
    return () => window.clearInterval(id);
  }, []);
  if (!target) return null;
  return (
    <div className="mt-5 flex items-center gap-5">
      <motion.span
        className="size-16 shrink-0 rounded-full"
        animate={{ scale: phase === 'in' ? 1 : 0.62 }}
        transition={{ duration: 4.5, ease: 'easeInOut' }}
        style={{ background: 'radial-gradient(circle at 40% 35%, #fffaf0, #f0dcc6 55%, rgba(240,220,198,0.2))', boxShadow: '0 0 30px rgba(255,236,210,0.45)' }}
        aria-hidden
      />
      <div className="min-w-0">
        <AnimatePresence mode="wait">
          <motion.p key={phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="font-playfair text-[19px] italic leading-snug">
            {phase === 'in' ? 'Breathe in: ' : 'Breathe out: '}“{phase === 'in' ? target.inhale : target.exhale}”
          </motion.p>
        </AnimatePresence>
        <p className={`${TYPE.small} mt-1 text-white/60`}>
          {target.book === 'Psalms' ? 'Psalm' : target.book} {target.chapter}:{target.verse}
        </p>
        <div className="mt-4">
          <PrimaryButton onClick={onBegin}>
            {TASTES.meditate.begin} <ArrowRight className="size-4" />
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

/** Rest, serving, fasting, sharing: a small commitment for today */
const COMMIT: Record<string, { ask: string; placeholder: string }> = {
  serve: { ask: 'Who comes to mind?', placeholder: 'Bring a meal to…' },
  share: { ask: 'Who could you tell?', placeholder: 'I’ll tell…' },
  fast: { ask: 'What will you set aside?', placeholder: 'Lunch, my phone, …' },
  rest: { ask: 'When will you stop today?', placeholder: 'After dinner, for an hour…' },
};

function CommitTaste({ id, onBegin }: { id: string; onBegin: () => void }) {
  const c = COMMIT[id];
  const [text, setText] = useState('');
  return (
    <div className="mt-5">
      {c && (
        <label className="block">
          <span className={`${TYPE.small} text-white/70`}>{c.ask} (just for you)</span>
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={c.placeholder}
            className={`mt-1.5 w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-white outline-none placeholder:text-white/35 focus:border-white/40 ${TYPE.body}`}
          />
        </label>
      )}
      <div className="mt-4">
        <PrimaryButton onClick={onBegin}>
          {TASTES[id]?.begin} <ArrowRight className="size-4" />
        </PrimaryButton>
      </div>
    </div>
  );
}

// ---- Gratitude: three gifts ----

function GratitudeTaste({ onDone, onGuided, onGift }: { onDone: () => void; onGuided: () => void; onGift?: (text: string) => void }) {
  const [gifts, setGifts] = useState<string[]>([]);
  const [text, setText] = useState('');
  const add = () => {
    const g = text.trim();
    if (!g) return;
    const next = [...gifts, g];
    setGifts(next);
    setText('');
    onGift?.(g);
    if (next.length === 3) {
      logActivity({ type: 'gratitude', label: 'Gratitude' });
      window.setTimeout(onDone, 1400);
    }
  };
  const left = 3 - gifts.length;
  return (
    <div className="mt-5">
      {left > 0 ? (
        <>
          <form
            onSubmit={e => {
              e.preventDefault();
              add();
            }}
            className="flex gap-2"
          >
            <input
              autoFocus
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder={['One gift from today…', 'Another…', 'And one more…'][gifts.length]}
              aria-label={`Gift ${gifts.length + 1} of 3`}
              className={`min-w-0 flex-1 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-white outline-none placeholder:text-white/40 focus:border-white/40 ${TYPE.bodyL}`}
            />
            <button type="submit" disabled={!text.trim()} className={`shrink-0 rounded-xl bg-white px-4 font-medium text-[#111] transition-opacity disabled:opacity-40 ${TYPE.body}`}>
              Thank Him
            </button>
          </form>
          <p className={`${TYPE.small} mt-2.5 text-white/60`}>
            {gifts.length === 0 ? 'Small things count: a meal, a conversation, the weather.' : `${left} more.`}
          </p>
          {gifts.length === 0 && (
            <button type="button" onClick={onGuided} className={`mt-3 text-white/60 underline-offset-4 hover:text-white hover:underline ${TYPE.small}`}>
              Or take the fuller guided version
            </button>
          )}
        </>
      ) : (
        <p className={`${TYPE.bodyL} text-white/90`}>Three gifts, each one from Him. “Every good and perfect gift is from above.” (James 1:17)</p>
      )}
    </div>
  );
}

// ---- Read Scripture, right here ----

function ReadTaste({ onDone, hideLabel }: { onDone: () => void; hideLabel?: boolean }) {
  const reading = useMemo(() => todaysReading(), []);
  const [passages, setPassages] = useState<BiblePassage[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [atEnd, setAtEnd] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all(reading.refs.map(r => fetchPassage({ book: r.book, chapter: r.chapter }, { translation: 'BSB' })))
      .then(p => live && setPassages(p))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [reading]);

  const finish = () => {
    reading.refs.forEach(r => {
      addToReadingHistory(r.book, r.chapter);
      markChapterRead(r.book, r.chapter);
    });
    onDone();
  };

  const first = passages?.[0]?.verses.slice(0, 2) ?? [];
  return (
    <div className="mt-4">
      {/* The passage, unless the page around it already says */}
      {!hideLabel && (
        <p className={`${TYPE.small} text-white/65`}>
          {reading.label}
          {reading.title ? ` · ${reading.title}` : ''}
        </p>
      )}
      {failed ? (
        <p className={`${TYPE.body} mt-3 text-white/80`}>The passage didn’t load. Check your connection and try again.</p>
      ) : !passages ? (
        <div className="mt-3 h-16 animate-pulse rounded-xl bg-white/10" />
      ) : !open ? (
        <>
          <p className="mt-3 font-playfair text-[18px] leading-relaxed text-white/90">
            {first.map(v => (
              <span key={v.number}>
                <sup className="mr-1 text-[10px] text-white/50">{v.number}</sup>
                {v.text}{' '}
              </span>
            ))}
            <span className="text-white/50">…</span>
          </p>
          <div className="mt-5">
            <PrimaryButton onClick={() => setOpen(true)}>
              {TASTES.scripture.begin} <ArrowRight className="size-4" />
            </PrimaryButton>
          </div>
        </>
      ) : (
        <>
          <div
            className="mt-3 max-h-[46vh] overflow-y-auto pr-2"
            onScroll={e => {
              const el = e.currentTarget;
              if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) setAtEnd(true);
            }}
            ref={el => {
              // A short passage has no scrolling to do
              if (el && el.scrollHeight <= el.clientHeight + 40 && !atEnd) setAtEnd(true);
            }}
          >
            {passages.map((p, i) => (
              <div key={i} className={i ? 'mt-6' : ''}>
                {passages.length > 1 && <p className={`${TYPE.label} mb-2 text-white/60`}>{p.reference}</p>}
                <p className="font-playfair text-[18px] leading-[1.75] text-white/90">
                  {p.verses.map(v => (
                    <span key={v.number}>
                      <sup className="mr-1 text-[10px] text-white/50">{v.number}</sup>
                      {v.text}{' '}
                    </span>
                  ))}
                </p>
                {p.copyright && <p className="mt-3 text-[10px] leading-snug text-white/40">{p.copyright}</p>}
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-4">
            <PrimaryButton onClick={finish} disabled={!atEnd}>
              I’ve read it
            </PrimaryButton>
            {!atEnd && <span className={`${TYPE.small} text-white/55`}>Take your time. Read to the end.</span>}
          </div>
        </>
      )}
    </div>
  );
}
