import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Volume2, VolumeX } from 'lucide-react';
import type { BibleReference } from '@/lib/bibleApi';
import type { Photo } from '@/lib/timewalk/data';
import type { DayInTheLife } from '@/lib/timewalk/scale';
import { playAmbient, setSoundOn, soundOn, stopAmbient } from '@/lib/sound/ambient';
import { DraftBadge } from './FindCard';
import { PhotoCredit } from './PhotoViewer';

/** The sky's colour at a clock hour: night, dawn, day, dusk */
function skyAt(h: number): string {
  const t = ((h % 24) + 24) % 24;
  if (t < 5 || t >= 20.5) return 'linear-gradient(to bottom, #030712, #0b1530)';
  if (t < 7) return 'linear-gradient(to bottom, #1e2a4a, #c77b62 70%, #f2b980)';
  if (t < 17) return 'linear-gradient(to bottom, #6fa3d8, #cfe3f2 75%, #efe3c8)';
  if (t < 19) return 'linear-gradient(to bottom, #4a5c8c, #d9805a 65%, #f3c27e)';
  return 'linear-gradient(to bottom, #141b36, #4a3456 70%, #8a5a5a)';
}

/**
 * A day in the life: hour by hour through a place and time, the sky turning with the hours, each
 * hour tied to the passages that mention it. The place's photo sits under the sky's colour.
 */
export function DayInLife({ day, photo, onClose, onOpenBible }: { day: DayInTheLife; photo?: Photo; onClose: () => void; onOpenBible: (ref: BibleReference) => void }) {
  const [i, setI] = useState(0);
  const [sound, setSound] = useState(soundOn());
  const hour = day.hours[i];
  const night = hour.clock < 5 || hour.clock >= 20.5;

  useEffect(() => {
    if (sound) playAmbient(hour.sound ?? (night ? 'night' : 'wind'));
  }, [sound, i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopAmbient(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setI(n => Math.min(day.hours.length - 1, n + 1));
      if (e.key === 'ArrowLeft') setI(n => Math.max(0, n - 1));
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [day.hours.length, onClose]);

  return (
    <div className="fixed inset-0 z-[70] overflow-hidden font-sans text-white animate-in fade-in duration-500" role="dialog" aria-label={day.title}>
      <div className="absolute inset-0 transition-[background] duration-[1500ms]" style={{ background: skyAt(hour.clock) }} />
      {photo && <img src={photo.large} alt={photo.alt} className="absolute inset-0 h-full w-full object-cover mix-blend-soft-light transition-opacity duration-1000" style={{ opacity: night ? 0.25 : 0.55 }} />}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/30" />

      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 pt-4">
        <button type="button" onClick={onClose} className="inline-flex items-center gap-2 rounded-full bg-black/40 px-4 py-2 text-sm hover:bg-black/60">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <button
          type="button"
          onClick={() => {
            const next = !sound;
            setSound(next);
            setSoundOn(next);
            if (!next) stopAmbient();
          }}
          className="inline-flex items-center gap-2 rounded-full bg-black/40 px-4 py-2 text-sm hover:bg-black/60"
        >
          {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />} {sound ? 'Sound on' : 'Sound off'}
        </button>
      </div>

      <div className="absolute inset-0 overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-end px-6 pb-10 pt-24">
          <p className="text-[11px] uppercase tracking-[0.28em] text-white/70">
            {day.where}
            {!day.reviewed && <DraftBadge />}
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl">{day.title}</h1>
          {i === 0 && <p className="mt-3 max-w-xl text-white/75">{day.intro}</p>}

          {/* The hour */}
          <section key={i} className="mt-8 rounded-3xl border border-white/15 bg-black/45 p-6 backdrop-blur-sm animate-in fade-in slide-in-from-bottom-2 duration-700">
            <p className="text-[11px] uppercase tracking-[0.22em] text-white/60">{hour.label}</p>
            <h2 className="mt-1 font-serif text-3xl">{hour.title}</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-white/85">{hour.text}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {hour.refs.map(r => (
                <button key={r.label} type="button" onClick={() => onOpenBible(r.ref)} className="rounded-full border border-white/25 px-2.5 py-0.5 text-xs text-white/80 hover:bg-white/10">
                  {r.label}
                </button>
              ))}
            </div>
          </section>

          {photo && <PhotoCredit photo={photo} className="mt-3 text-[10px] text-white/45" prefix="Behind: the place as it is today, not as it was then · " />}

          {/* Through the day */}
          <div className="mt-6 flex items-center gap-3">
            <button type="button" onClick={() => setI(n => Math.max(0, n - 1))} disabled={i === 0} aria-label="Earlier" className="flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="flex flex-1 gap-1.5">
              {day.hours.map((h, n) => (
                <button key={h.label} type="button" onClick={() => setI(n)} className="group flex-1 text-left" aria-label={h.label}>
                  <span className={`block h-1.5 rounded-full transition-colors ${n === i ? 'bg-white' : n < i ? 'bg-white/50' : 'bg-white/20 group-hover:bg-white/40'}`} />
                  <span className={`mt-1.5 hidden text-[10px] uppercase tracking-[0.12em] sm:block ${n === i ? 'text-white' : 'text-white/50'}`}>{h.label}</span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setI(n => Math.min(day.hours.length - 1, n + 1))} disabled={i === day.hours.length - 1} aria-label="Later" className="flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
