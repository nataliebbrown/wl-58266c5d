// ============ Your month of check-ins ============
//
// A gentle look back: each day as two small colors (their heart, and where they were with God),
// the words they chose most, any day's words and note, and (if they turn it on) something Sophia noticed.

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { TYPE } from '@/components/home/homeTheme';
import { GOD_PLACES, HEART_AREAS, getCheckIns, godWord, heartWord } from '@/lib/checkin/checkin';
import { NOTICE_AFTER, monthOf, mostOften, noticePattern, noticingOn, setNoticing } from '@/lib/checkin/overTime';


const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function CheckInMonth({ onClose }: { onClose: () => void }) {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [day, setDay] = useState<number | null>(now.getDate());
  const [noticing, setNoticingState] = useState(() => noticingOn());
  const all = useMemo(() => getCheckIns(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const month = monthOf(ym.y, ym.m, all);
  const often = mostOften([...month.values()]);
  const pattern = noticing ? noticePattern(all) : null;

  const first = new Date(ym.y, ym.m, 1).getDay();
  const days = new Date(ym.y, ym.m + 1, 0).getDate();
  const isThisMonth = ym.y === now.getFullYear() && ym.m === now.getMonth();
  const step = (d: number) => {
    setDay(null);
    setYm(({ y, m }) => {
      const t = new Date(y, m + d, 1);
      return { y: t.getFullYear(), m: t.getMonth() };
    });
  };
  const picked = day ? month.get(day) : undefined;

  return createPortal(
    // A dialog over a dimmed Home: click outside or press Escape to close
    <div className="dark fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[3px]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Your month of check-ins"
        onClick={e => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-[600px] flex-col overflow-y-auto rounded-[28px] border border-white/12 px-7 pb-7 pt-6 text-white shadow-[0_30px_90px_rgba(0,0,0,0.5)]"
        style={{ background: 'linear-gradient(to bottom, #1f1b2b, #15121e)' }}
      >
        <div className="flex items-center justify-between">
          <p className={`${TYPE.label} text-white/65`}>Your heart this month</p>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <button type="button" onClick={() => step(-1)} className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Previous month">
            <ChevronLeft className="size-5" />
          </button>
          <h2 className={TYPE.title}>
            {MONTHS[ym.m]} {ym.y}
          </h2>
          <button type="button" onClick={() => step(1)} disabled={isThisMonth} className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-20" aria-label="Next month">
            <ChevronRight className="size-5" />
          </button>
        </div>

        {/* The month: two colors a day */}
        <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <span key={i} className={`${TYPE.label} pb-1 text-white/40`}>
              {d}
            </span>
          ))}
          {Array.from({ length: first }, (_, i) => (
            <span key={`b${i}`} />
          ))}
          {Array.from({ length: days }, (_, i) => {
            const d = i + 1;
            const c = month.get(d);
            const h = c ? heartWord(c.heart.id) : undefined;
            const g = c ? godWord(c.god.id) : undefined;
            const future = isThisMonth && d > now.getDate();
            return (
              <button
                key={d}
                type="button"
                disabled={future}
                onClick={() => setDay(d)}
                aria-label={`${MONTHS[ym.m]} ${d}${h && g ? `: ${h.word}, ${g.word} with God` : ''}`}
                className={`flex h-12 flex-col items-center justify-center gap-1 rounded-xl transition-colors ${day === d ? 'bg-white/15 ring-1 ring-white/40' : 'hover:bg-white/[0.06]'} disabled:opacity-25`}
              >
                <span className={`text-[11px] ${c ? 'text-white/80' : 'text-white/35'}`}>{d}</span>
                {h && g ? (
                  <span className="flex gap-1">
                    <span className="size-2.5 rounded-full" style={{ background: HEART_AREAS[h.area].colour }} />
                    <GodMark colour={GOD_PLACES[g.place].colour} />
                  </span>
                ) : (
                  <span className="h-2.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* A day */}
        <div className="mt-5 min-h-[92px] rounded-2xl bg-white/[0.06] px-4 py-3.5">
          {picked ? (
            <>
              <p className={`${TYPE.small} text-white/55`}>
                {MONTHS[ym.m]} {day}
              </p>
              <p className={`${TYPE.body} mt-1`}>
                <span className="font-medium">Your heart: {heartWord(picked.heart.id)?.word}</span>
                <span className="text-white/60"> · {heartWord(picked.heart.id)?.meaning}</span>
              </p>
              <p className={TYPE.body}>
                <span className="font-medium">With God: {godWord(picked.god.id)?.word}</span>
                <span className="text-white/60"> · {godWord(picked.god.id)?.meaning}</span>
              </p>
              {picked.note && <p className={`${TYPE.body} mt-2 italic text-white/80`}>“{picked.note}”</p>}
            </>
          ) : (
            <p className={`${TYPE.body} text-white/55`}>{month.size ? 'Tap a day to see what you chose.' : 'No check-ins this month yet.'}</p>
          )}
        </div>

        {month.size > 0 && (often.heart.length > 0 || often.god.length > 0) && (
          <p className={`${TYPE.body} mt-4 text-white/75`}>
            Most often this month: <span className="text-white">{often.heart.join(', ')}</span>
            {often.god.length > 0 && (
              <>
                {' '}
                · with God, <span className="text-white">{often.god.join(', ')}</span>
              </>
            )}
          </p>
        )}

        {/* What the marks mean: a dot for their heart, a star for where they were with God */}
        <div className="mt-5 grid grid-cols-2 gap-x-4">
          <div className="flex flex-col gap-1.5">
            <p className={`${TYPE.label} text-white/45`}>Your heart</p>
            {Object.entries(HEART_AREAS).map(([k, a]) => (
              <span key={k} className={`flex items-center gap-2 ${TYPE.small} text-white/65`}>
                <span className="size-2.5 rounded-full" style={{ background: a.colour }} /> {a.name}
              </span>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <p className={`${TYPE.label} text-white/45`}>With God</p>
            {Object.entries(GOD_PLACES).map(([k, p]) => (
              <span key={k} className={`flex items-center gap-2 ${TYPE.small} text-white/65`}>
                <GodMark colour={p.colour} /> {p.name}
              </span>
            ))}
          </div>
        </div>

        {/* Sophia noticing, only if they want it */}
        <div className="mt-6 rounded-2xl border border-white/12 px-4 py-4">
          <label className="flex cursor-pointer items-start gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={noticing}
              onClick={() => {
                setNoticing(!noticing);
                setNoticingState(!noticing);
              }}
              className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${noticing ? 'bg-white' : 'bg-white/20'}`}
            >
              <span className={`absolute top-0.5 size-5 rounded-full transition-all ${noticing ? 'left-[22px] bg-[#111]' : 'left-0.5 bg-white'}`} />
            </button>
            <span>
              <span className={`block font-medium ${TYPE.body}`}>Let Sophia notice patterns</span>
              <span className={`block ${TYPE.small} text-white/60`}>Sophia will look for links between your check-ins and your daily practices, and mention one now and then. Off by default.</span>
            </span>
          </label>
          {noticing && (
            <p className={`${TYPE.body} mt-3 text-white/85`}>
              {pattern ?? (all.length < NOTICE_AFTER ? `I’ll share something once you’ve checked in a few more times (${all.length} of ${NOTICE_AFTER} so far).` : 'Nothing stands out yet. I’ll tell you if something does.')}
            </p>
          )}
        </div>

        <p className={`${TYPE.small} mt-5 text-white/45`}>Your check-ins stay on this device.</p>
      </div>
    </div>,
    document.body
  );
}

/** Where they were with God: a small star, so it never reads as a second heart color */
function GodMark({ colour }: { colour: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-3" aria-hidden>
      <path d="M12 1.5l3 7.5 8 .6-6.1 5.2 1.9 7.7L12 18.3l-6.8 4.2 1.9-7.7L1 9.6l8-.6z" fill={colour} />
    </svg>
  );
}
