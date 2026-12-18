// ============ Journal: Check-ins ============
//
// Knowing yourself before God, over time: Your month (the daily check-in) and Your wholeness (the
// weekly check-in, a flower for each week). Writing stays Journal's main job; this sits beside it.

import { useEffect, useState } from 'react';
import { CalendarHeart, Plus } from 'lucide-react';
import { getCheckIns } from '@/lib/checkin/checkin';
import { AREAS, LIVE_WHOLE, stateName } from '@/lib/wholeness/areas';
import { WHOLENESS_EVENT, checkThisWeek, getChecks, type WholenessCheck } from '@/lib/wholeness/weekly';
import { WholenessFlower } from './WholenessFlower';

/** Re-read when a check-in is saved */
export function useChecks(): WholenessCheck[] {
  const [checks, setChecks] = useState(() => getChecks());
  useEffect(() => {
    const on = () => setChecks(getChecks());
    window.addEventListener(WHOLENESS_EVENT, on);
    return () => window.removeEventListener(WHOLENESS_EVENT, on);
  }, []);
  return checks;
}

const weekLabel = (week: string) => `Week of ${new Date(`${week}T12:00:00`).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}`;

export function CheckInsList({ selected, onSelect, onMonth, onCheckIn }: { selected: string | null; onSelect: (id: string) => void; onMonth: () => void; onCheckIn: () => void }) {
  const checks = useChecks();
  const days = getCheckIns().length;
  const row = 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors';
  return (
    <div className="flex flex-col gap-1" data-testid="journal-checkins">
      <button type="button" onClick={onMonth} className={`${row} hover:bg-foreground/[0.04]`}>
        <CalendarHeart className="size-5 shrink-0 text-[#3977C4] dark:text-[#79A4D8]" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[14px] font-medium text-foreground">Your month</span>
          <span className="text-[12px] text-foreground/50">{days ? `Your heart and God, day by day · ${days} check-in${days === 1 ? '' : 's'}` : 'Your daily check-ins, once you’ve done one'}</span>
        </span>
      </button>

      <p className="px-3 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Your wholeness</p>
      {!checkThisWeek() && (
        <button type="button" onClick={onCheckIn} className={`${row} hover:bg-foreground/[0.04]`}>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-dashed border-foreground/25">
            <Plus className="size-4 text-foreground/55" />
          </span>
          <span className="text-[14px] text-foreground/80">Check in for this week</span>
        </button>
      )}
      {checks.length === 0 ? (
        <p className="px-3 py-2 text-[13px] leading-relaxed text-foreground/50">Once a week, bring every part of your life before God. Each week becomes a flower here.</p>
      ) : (
        checks.map(c => (
          <button key={c.id} type="button" onClick={() => onSelect(c.id)} className={`${row} ${selected === c.id ? 'bg-foreground/[0.08]' : 'hover:bg-foreground/[0.04]'}`}>
            <WholenessFlower check={c} size={40} label={false} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[14px] font-medium text-foreground">{weekLabel(c.week)}</span>
              <span className="truncate text-[12px] text-foreground/50">Focus: {AREAS[c.focus].name}</span>
            </span>
          </button>
        ))
      )}
    </div>
  );
}

export function CheckInDetail({ id }: { id: string | null }) {
  const checks = useChecks();
  const c = checks.find(x => x.id === id) ?? checks[0];
  if (!c)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
        <WholenessFlower check={null} size={96} label={false} />
        <p className="max-w-sm text-[14px] leading-relaxed text-foreground/55">
          “Search me, O God, and know my heart.” Your weekly check-ins will appear here, with your walk with God at the centre and every part of your life around it.
        </p>
      </div>
    );
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-10 text-center" data-testid="checkin-detail">
      <p className="text-[12px] uppercase tracking-[0.18em] text-foreground/45">{weekLabel(c.week)}</p>
      <div className="my-5">
        <WholenessFlower check={c} size={160} />
      </div>
      <p className="text-[14px] text-foreground/60">Where you asked for God’s help</p>
      <p className="font-serif text-2xl text-foreground/90">{AREAS[c.focus].name}</p>
      <ul className="mt-7 w-full divide-y divide-foreground/10 text-left">
        <li className="flex items-center justify-between py-2.5 text-[14px]">
          <span className="flex items-center gap-2 text-foreground/85">
            <span className="size-2.5 rounded-full" style={{ background: AREAS.god.colour }} aria-hidden /> {AREAS.god.name}
          </span>
          <span className="text-foreground/55">{c.god ? stateName(c.god) : 'Not answered'}</span>
        </li>
        {LIVE_WHOLE.map(a => (
          <li key={a} className="flex items-center justify-between py-2.5 text-[14px]">
            <span className="flex items-center gap-2 text-foreground/85">
              <span className="size-2.5 rounded-full" style={{ background: AREAS[a].colour }} aria-hidden /> {AREAS[a].name}
            </span>
            <span className="text-foreground/55">{c.areas[a] ? stateName(c.areas[a]!) : 'Not answered'}</span>
          </li>
        ))}
      </ul>
      {c.note && <p className="mt-6 w-full rounded-2xl bg-foreground/[0.04] px-4 py-3 text-left font-serif text-[16px] italic leading-relaxed text-foreground/75">{c.note}</p>}
    </div>
  );
}
