import { useState } from 'react';
import { X } from 'lucide-react';
import { useInstall } from '@/lib/app/install';
import { daysWithUs } from '@/lib/home/beginner';
import { TYPE, type HomeTheme } from './homeTheme';

const KEY = 'wl-install-note';
/** A few days in, they know they like it */
const AFTER_DAYS = 3;
const SNOOZE_MS = 30 * 86_400_000;

function hidden(): boolean {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'no') return true;
    return !!v && Date.now() - Number(v) < SNOOZE_MS;
  } catch {
    return true;
  }
}

/** A gentle, occasional note: keep Wholelicity in your Dock (Chrome installs it; Safari says how) */
export function HomeInstallNote({ theme }: { theme: HomeTheme }) {
  const { installed, canPrompt, browser, install } = useInstall();
  const [gone, setGone] = useState(() => hidden());
  const desktop = typeof window !== 'undefined' && window.matchMedia?.('(min-width: 1024px) and (pointer: fine)').matches;
  if (gone || installed || !desktop || daysWithUs() < AFTER_DAYS || !(canPrompt || browser === 'safari' || browser === 'chromium')) return null;
  const snooze = (forever = false) => {
    try {
      localStorage.setItem(KEY, forever ? 'no' : String(Date.now()));
    } catch {
      /* ignore */
    }
    setGone(true);
  };
  return (
    <section data-testid="home-install-note" className="relative flex w-full items-center gap-4 overflow-hidden rounded-[28px] border px-[30px] py-5" style={{ background: theme.constellation.bg, borderColor: theme.card.border }}>
      <img src="/icons/icon-192.png" alt="" className="size-11 shrink-0 rounded-[11px]" />
      <div className="min-w-0 flex-1">
        <p className={`font-medium text-white ${TYPE.body}`}>Keep Wholelicity in your Dock</p>
        <p className={TYPE.small} style={{ color: theme.portraits.desc }}>
          {canPrompt
            ? 'Open it in its own window, like any other app.'
            : browser === 'safari'
              ? 'In Safari, choose File › Add to Dock (macOS Sonoma or later).'
              : 'In Chrome, use the install icon at the right of the address bar.'}
        </p>
      </div>
      {canPrompt && (
        <button
          type="button"
          onClick={() => install().then(ok => ok && setGone(true))}
          className={`h-10 shrink-0 rounded-[20px] px-5 font-medium transition-opacity hover:opacity-90 ${TYPE.body}`}
          style={{ background: theme.reading.cta, color: theme.reading.ctaText }}
        >
          Install
        </button>
      )}
      <button type="button" onClick={() => snooze()} onDoubleClick={() => snooze(true)} className="shrink-0 rounded-full p-1.5 text-white/50 hover:bg-white/10 hover:text-white" aria-label="Not now" title="Not now (it’ll ask again in a month)">
        <X className="size-4" />
      </button>
    </section>
  );
}
