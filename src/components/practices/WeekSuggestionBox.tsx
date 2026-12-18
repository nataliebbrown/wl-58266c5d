// ============ Sophia's suggestion for the week: nothing is added until they accept ============

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { AREAS } from '@/lib/wholeness/areas';
import { acceptSuggestion, describeItem, dismissSuggestion, weekSuggestion } from '@/lib/wholeness/plan';

const TONES = {
  home: {
    box: 'rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-4',
    label: 'text-[11px] font-semibold uppercase tracking-[0.1em] text-white/70',
    name: 'text-[15px] font-medium text-white',
    reason: 'text-[13px] text-white/65',
    tickOn: 'bg-white border-white text-[#1b1726]',
    tickOff: 'border-white/35',
    primary: 'bg-white text-[#1b1726]',
    secondary: 'text-white/65 hover:text-white',
  },
  page: {
    box: 'rounded-2xl border border-[#3977C4]/25 bg-[#3977C4]/[0.06] px-4 py-4',
    label: 'text-[11px] font-semibold uppercase tracking-[0.1em] text-foreground/55',
    name: 'text-[15px] font-medium text-foreground/90',
    reason: 'text-[13px] text-foreground/55',
    tickOn: 'bg-foreground border-foreground text-background',
    tickOff: 'border-foreground/25',
    primary: 'bg-foreground text-background',
    secondary: 'text-foreground/55 hover:text-foreground',
  },
};

/**
 * onAnswered fires after they add or say not this week. The check-in keeps the confirmation
 * showing (keepConfirmation); on Home and Practices it fades after a few seconds.
 */
export function WeekSuggestionBox({
  tone = 'page',
  version = 0,
  onDone,
  keepConfirmation = false,
}: {
  tone?: 'page' | 'home';
  version?: number;
  onDone?: () => void;
  keepConfirmation?: boolean;
}) {
  const s = weekSuggestion();
  // What they just added, to acknowledge it
  const [added, setAdded] = useState<string[] | null>(null);
  useEffect(() => {
    if (!added || keepConfirmation) return;
    const t = window.setTimeout(() => setAdded(null), 6000);
    return () => window.clearTimeout(t);
  }, [added, keepConfirmation]);
  const key = s ? s.items.map(i => i.id).join(',') : '';
  const [chosen, setChosen] = useState<Set<string>>(() => new Set(s?.items.map(i => i.id)));
  useEffect(() => setChosen(new Set(s?.items.map(i => i.id))), [key, version]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = TONES[tone];
  if (added)
    return (
      <div className={t.box} role="status" data-testid="week-suggestion-added">
        <p className={`flex items-center gap-2 ${t.name}`}>
          <Check className="size-4 shrink-0" /> Added to your practices for this week
        </p>
        <p className={`mt-1 ${t.reason}`}>{added.join(', ')}. You’ll find {added.length === 1 ? 'it' : 'them'} under This week.</p>
      </div>
    );
  if (!s || s.status !== 'pending') return null;
  const toggle = (id: string) =>
    setChosen(c => {
      const n = new Set(c);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className={t.box} data-testid="week-suggestion">
      <p className={t.label}>Sophia suggests for this week</p>
      <ul className="mt-3 flex flex-col gap-3">
        {s.items.map(item => {
          const d = describeItem(item.id);
          if (!d) return null;
          const on = chosen.has(item.id);
          return (
            <li key={item.id}>
              <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle(item.id)} className="flex w-full items-start gap-3 text-left">
                <span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border ${on ? t.tickOn : t.tickOff}`}>{on && <Check className="size-3.5" />}</span>
                <span className="flex min-w-0 flex-col">
                  <span className={`flex items-center gap-2 ${t.name}`}>
                    {d.name}
                    <span className="size-2 shrink-0 rounded-full" style={{ background: AREAS[d.area].colour }} aria-hidden />
                  </span>
                  <span className={t.reason}>{item.reason}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={chosen.size === 0}
          onClick={() => {
            const ids = s.items.map(i => i.id).filter(id => chosen.has(id));
            acceptSuggestion(ids);
            setAdded(ids.map(id => describeItem(id)?.name).filter((n): n is string => !!n));
            onDone?.();
          }}
          className={`rounded-full px-4 py-1.5 text-[13px] font-medium hover:opacity-90 disabled:opacity-40 ${t.primary}`}
        >
          {chosen.size === s.items.length ? 'Add all to this week' : 'Add to this week'}
        </button>
        <button
          type="button"
          onClick={() => {
            dismissSuggestion();
            onDone?.();
          }}
          className={`text-[13px] ${t.secondary}`}
        >
          Not this week
        </button>
      </div>
    </div>
  );
}
