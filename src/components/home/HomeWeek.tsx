import { useMemo } from 'react';
import { useTimePeriod } from '@/lib/timeAwareness';
import { dateKey, getActivities } from '@/lib/activityLog';
import { daysPracticedThisWeek, getRhythm, orderForTime, weekDots } from '@/lib/today/practices';
import { TYPE, type HomeTheme } from './homeTheme';

/** "This week": a gentle look back at your rhythm, no streaks */
/** compact: the right column's version, above Sophia's pane (smaller padding, dots across the full width) */
export function HomeWeek({ theme, compact = false }: { theme: HomeTheme; compact?: boolean }) {
  const { period } = useTimePeriod();
  const events = useMemo(() => getActivities(), []);
  const today = dateKey(new Date());
  const practiced = orderForTime(getRhythm(), period)
    .map(p => ({ p, n: daysPracticedThisWeek(p, events) }))
    .filter(x => x.n > 0);

  return (
    <section data-testid="home-week" className={`flex w-full shrink-0 flex-col overflow-hidden rounded-[28px] border max-sm:px-5 ${compact ? 'gap-4 px-6 py-5' : 'gap-5 px-[30px] pb-7 pt-7'}`} style={{ background: theme.constellation.bg, borderColor: theme.card.border }}>
      {compact ? (
        <p className={TYPE.label} style={{ color: theme.card.title }}>
          This week
        </p>
      ) : (
        <div className="flex w-full flex-col gap-[15px]">
          <h3 className={TYPE.heading} style={{ color: theme.card.title }}>
            This week
          </h3>
          <span className="h-px w-full" style={{ background: theme.card.divider }} />
        </div>
      )}

      <div className={`flex justify-between ${compact ? 'w-full' : 'max-w-md'}`}>
        {weekDots(events).map(d => {
          const isToday = d.key === today;
          return (
            <div key={d.key} className="flex flex-col items-center gap-2">
              <span className={`${TYPE.small} ${isToday ? 'font-medium' : ''}`} style={{ color: isToday ? theme.card.title : theme.portraits.desc, opacity: isToday ? 1 : 0.7 }}>
                {new Date(`${d.key}T12:00:00`).toLocaleDateString(undefined, { weekday: 'narrow' })}
              </span>
              <span
                className="size-3.5 rounded-full"
                style={{
                  background: d.active ? theme.reading.fill : 'rgba(255,255,255,0.12)',
                  boxShadow: isToday ? `0 0 0 2px ${theme.constellation.bg}, 0 0 0 3.5px ${theme.card.divider}` : undefined,
                }}
              />
            </div>
          );
        })}
      </div>

      {practiced.length > 0 && (
        <div className={`flex flex-wrap gap-x-5 gap-y-1.5 ${TYPE.body}`}>
          {practiced.map(({ p, n }) => (
            <span key={p.id} style={{ color: theme.card.title }}>
              {p.name} <span style={{ color: theme.portraits.desc, opacity: 0.75 }}>· {n} {n === 1 ? 'day' : 'days'}</span>
            </span>
          ))}
        </div>
      )}

      <p className={TYPE.small} style={{ color: theme.portraits.desc, opacity: 0.75 }}>
        No streaks here. Every day is a fresh start with Him.
      </p>
    </section>
  );
}
