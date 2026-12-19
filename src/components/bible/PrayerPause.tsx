import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { fetchPassage } from '@/lib/bibleApi';
import { getPrayerPause, logPrayed, markPrayerShown, pauseWords, REMINDER_OPTIONS, setPrayerReminder, type PrayerReminder } from '@/lib/prayerPause';
import { getExperience } from '@/lib/experience';
import { PrayingHands } from '@/components/icons/PrayingHands';

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** A reference that opens to show its verse (in the BSB), right where it is */
function Cite({ label, refr }: { label: string; refr: Parameters<typeof fetchPassage>[0] }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (!open || text) return;
    fetchPassage(refr, { translation: 'BSB' })
      .then(p => setText(p.verses.map(v => v.text).join(' ') || p.text))
      .catch(() => setText('Couldn’t load this verse.'));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="whitespace-nowrap text-[12px] not-italic text-[#3977C4] underline-offset-2 hover:underline dark:text-[#79A4D8]">
        {label}
      </button>
      {open && <span className="mt-1 block rounded-lg bg-foreground/[0.04] px-3 py-2 text-left font-scripture text-[14px] not-italic leading-6 text-foreground/70 animate-in fade-in">{text ?? '…'}</span>}
    </>
  );
}

/** A slow breath to settle into: in for four counts, out for six */
function Breath() {
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  useEffect(() => {
    if (reduced()) return;
    const t = window.setTimeout(() => setPhase(p => (p === 'in' ? 'out' : 'in')), phase === 'in' ? 4000 : 6000);
    return () => window.clearTimeout(t);
  }, [phase]);
  const still = reduced();
  return (
    <div className="flex flex-col items-center gap-3" aria-hidden>
      <div className="relative flex size-28 items-center justify-center">
        <span
          className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(57,119,196,0.38),rgba(57,119,196,0.08)_60%,transparent_72%)] dark:bg-[radial-gradient(circle,rgba(121,164,216,0.3),rgba(121,164,216,0.06)_60%,transparent_72%)]"
          style={{ transform: `scale(${still ? 0.85 : phase === 'in' ? 1 : 0.6})`, transition: `transform ${phase === 'in' ? 4 : 6}s ease-in-out` }}
        />
        <span className="size-2.5 rounded-full bg-[#3977C4]/60 dark:bg-[#79A4D8]/70" />
      </div>
      <p className="h-4 text-[11px] uppercase tracking-[0.24em] text-foreground/40">{still ? 'Be still' : phase === 'in' ? 'Breathe in' : 'Breathe out… be still'}</p>
    </div>
  );
}

/** Fades in after a moment (or is simply there, with reduced motion) */
const later = (delay: number) => (reduced() ? {} : { className: 'opacity-0', style: { animation: `wl-settle 1.2s ease-out ${delay}s forwards` } });

/** Words that settle in one at a time */
function Settle({ text, delay = 0, className = '' }: { text: string; delay?: number; className?: string }) {
  if (reduced()) return <span className={className}>{text}</span>;
  return (
    <span className={className}>
      {text.split(' ').map((w, i) => (
        <span key={i} className="inline-block opacity-0" style={{ animation: `wl-settle 0.9s ease-out ${delay + i * 0.12}s forwards` }}>
          {w}&nbsp;
        </span>
      ))}
    </span>
  );
}

/**
 * The pause before Scripture: be still, ask God to speak, and open the Word. "Pray with me" walks
 * through a written prayer, line by line. The first time, it says why and asks how often to come.
 */
export function PrayerPause({ onClose }: { onClose: () => void }) {
  const [first] = useState(() => !getPrayerPause().introduced);
  // Worded for their season (a hard season, doubts, exploring), and the written prayer offered first when it helps
  const [{ PAUSE, PRAYER, writtenFirst }] = useState(() => {
    const w = pauseWords();
    return { PAUSE: w, PRAYER: w.prayer, writtenFirst: getExperience().prayer.openWritten };
  });
  const [reminder, setReminder] = useState<PrayerReminder>(() => getPrayerPause().reminder);
  const [praying, setPraying] = useState(false);
  const [shownLines, setShownLines] = useState(0);
  // Focus the pause itself (keyboard and screen readers start here), once
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus({ preventScroll: true }), []);

  // The prayer comes a line at a time, slowly enough to pray it
  useEffect(() => {
    if (!praying) return;
    if (reduced()) return setShownLines(PRAYER.length);
    if (shownLines >= PRAYER.length) return;
    const t = window.setTimeout(() => setShownLines(n => n + 1), shownLines === 0 ? 300 : 2600);
    return () => window.clearTimeout(t);
  }, [praying, shownLines]);

  const choose = (r: PrayerReminder) => {
    setReminder(r);
    setPrayerReminder(r);
  };
  const close = (prayed: boolean) => {
    markPrayerShown();
    if (first) setPrayerReminder(reminder);
    if (prayed) logPrayed();
    onClose();
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="A moment to pray" className="outline-none fixed inset-0 z-[100] flex justify-center overflow-y-auto overscroll-contain bg-background px-5 py-10 animate-in fade-in duration-700">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(57,119,196,0.10),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_50%_30%,rgba(121,164,216,0.10),transparent_60%)]" />
      <div className="relative my-auto flex w-full max-w-lg flex-col items-center text-center">
        <Breath />

        {!praying ? (
          <>
            <h2 className="mt-6 font-playfair text-[28px] leading-tight text-foreground sm:text-[32px]">
              <Settle text={PAUSE.heading} delay={0.3} />
            </h2>
            <p className={`mt-4 font-scripture text-[17px] leading-8 text-foreground/75 ${later(1.6).className ?? ''}`} style={later(1.6).style}>
              {PAUSE.body}
            </p>
            <div className={`mt-6 flex flex-col gap-3 ${later(2.6).className ?? ''}`} style={later(2.6).style}>
              {PAUSE.verses.map(v => (
                <p key={v.cite.label} className="font-scripture text-[16px] italic leading-7 text-foreground/80">
                  {v.text} <Cite label={v.cite.label} refr={v.cite.ref} />
                </p>
              ))}
            </div>
            {first && <p className="mt-6 text-[13px] leading-relaxed text-foreground/55">{PAUSE.why}</p>}

            <div className={`mt-8 flex items-center gap-2.5 ${writtenFirst ? 'flex-col-reverse sm:flex-row-reverse' : 'flex-col sm:flex-row'}`}>
              <button type="button" onClick={() => close(true)} className={writtenFirst ? 'inline-flex items-center gap-2 rounded-full border border-foreground/20 px-5 py-2.5 text-sm hover:bg-foreground/[0.05]' : 'inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background hover:opacity-90'}>
                I’ve prayed, open the Word <ArrowRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setPraying(true)} className={writtenFirst ? 'inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background hover:opacity-90' : 'inline-flex items-center gap-2 rounded-full border border-foreground/20 px-5 py-2.5 text-sm hover:bg-foreground/[0.05]'}>
                <PrayingHands className="h-4 w-4" /> Pray with me
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-6 text-[11px] uppercase tracking-[0.24em] text-foreground/45">Pray it slowly, in your own heart</p>
            <div className="mt-4 flex flex-col gap-2.5">
              {PRAYER.slice(0, shownLines).map((l, i) => (
                <p key={i} className="font-scripture text-[18px] leading-8 text-foreground/85 animate-in fade-in slide-in-from-bottom-1 duration-1000">
                  {l.line} {l.cite && <Cite label={l.cite.label} refr={l.cite.ref} />}
                </p>
              ))}
            </div>
            <div className={`mt-8 flex flex-col items-center gap-2.5 transition-opacity duration-700 sm:flex-row ${shownLines >= PRAYER.length ? 'opacity-100' : 'opacity-0'}`}>
              <button type="button" onClick={() => close(true)} className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background hover:opacity-90">
                Amen, open the Word <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            {shownLines < PRAYER.length && (
              <button type="button" onClick={() => setShownLines(PRAYER.length)} className="mt-4 text-[12px] text-foreground/45 hover:text-foreground/70">
                Show the whole prayer
              </button>
            )}
          </>
        )}

        {/* How often: chosen up front the first time; a quiet menu after that */}
        {first && !praying ? (
          <div className="mt-8 w-full rounded-2xl border border-foreground/10 p-4 text-left">
            <p className="text-[12px] font-medium text-foreground/70">When would you like this pause?</p>
            <div role="radiogroup" aria-label="When to pause to pray" className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
              {REMINDER_OPTIONS.map(o => (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={reminder === o.id}
                  onClick={() => choose(o.id)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${reminder === o.id ? 'bg-foreground/[0.07] text-foreground' : 'text-foreground/60 hover:bg-foreground/[0.03]'}`}
                >
                  <span className={`size-3.5 shrink-0 rounded-full border ${reminder === o.id ? 'border-[5px] border-foreground' : 'border-foreground/30'}`} />
                  {o.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-foreground/40">You can always pause to pray from the <PrayingHands className="inline h-3 w-3" /> button above the Bible, and change this in Settings.</p>
          </div>
        ) : first ? null : (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12px] text-foreground/45">
            <label className="inline-flex items-center gap-1.5">
              Remind me:
              <select value={reminder} onChange={e => choose(e.target.value as PrayerReminder)} className="rounded-full border border-foreground/15 bg-transparent px-2 py-1 text-[12px] text-foreground/70">
                {REMINDER_OPTIONS.map(o => (
                  <option key={o.id} value={o.id}>
                    {o.id === 'daily' ? 'Once a day' : o.id === 'always' ? 'Every time' : o.id === 'ask' ? 'Only when I ask' : 'Never'}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" onClick={() => close(false)} className="hover:text-foreground/70">
              Not now
            </button>
          </div>
        )}
        {first && (
          <button type="button" onClick={() => close(false)} className="mt-4 text-[12px] text-foreground/45 hover:text-foreground/70">
            Not now
          </button>
        )}
      </div>
    </div>
  );
}
