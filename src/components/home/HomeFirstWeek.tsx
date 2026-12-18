import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useExperience } from '@/lib/experience';
import { declineFirstWeek, dismissFirstWeek, firstStepsFor, getFirstWeek, startFirstWeek, weekProgress } from '@/lib/home/firstSteps';
import type { PersonaId } from '@/lib/home/beginner';
import { Check } from './homeIcons';
import { TYPE, type HomeTheme } from './homeTheme';

const ref = (book: string, chapter: number) => `${book === 'Psalms' ? 'Psalm' : book} ${chapter}`;

/** After the first three steps: seven short readings, one a day, each with a guide beside it */
export function HomeFirstWeek({ theme, onDone }: { theme: HomeTheme; onDone: () => void }) {
  const navigate = useNavigate();
  const { gentle } = useExperience();
  const [, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion(v => v + 1), []);
  useEffect(() => {
    const events = ['focus', 'home:progress'];
    events.forEach(e => window.addEventListener(e, refresh));
    return () => events.forEach(e => window.removeEventListener(e, refresh));
  }, [refresh]);

  const week = getFirstWeek();
  const copy = week ? firstStepsFor(week.persona) : null;
  if (!week || week.dismissed || !copy) return null;
  const days = copy.week.days;
  const p = weekProgress(days, week.startedAt);
  const i = p.current;
  const day = days[i];
  const open = (n: number) => navigate('/bible', { state: { initialReference: { book: days[n].book, chapter: days[n].chapter }, firstSteps: `week:${week.persona}:${n + 1}` } });
  const hide = () => {
    dismissFirstWeek();
    onDone();
  };

  return (
    <section data-testid="home-first-week" className="flex w-full flex-col gap-5 overflow-hidden rounded-[28px] border px-[30px] py-7 max-sm:px-5" style={{ background: theme.constellation.bg, borderColor: theme.card.border }}>
      <div className="flex flex-col gap-[15px]">
        <div className="flex items-baseline justify-between gap-3">
          <p className={`${TYPE.label} text-white/75`}>{copy.week.title}</p>
          {/* Seven days; no counting in a hard season */}
          {!gentle && (
            <span className="flex items-center gap-1.5" aria-label={`${p.doneCount} of ${days.length} days read`}>
              {days.map((_, n) => (
                <span key={n} className="size-2 rounded-full" style={{ background: p.readOn[n] ? theme.card.title : 'rgba(255,255,255,0.22)' }} />
              ))}
            </span>
          )}
        </div>
        <h3 className={TYPE.heading} style={{ color: theme.card.title }}>
          {p.finished ? 'You finished the week' : `Day ${i + 1} · ${day.title}`}
        </h3>
        <span className="h-px w-full" style={{ background: theme.card.divider }} />
      </div>

      {p.finished ? (
        <>
          <p className={`${TYPE.bodyL}`} style={{ color: theme.portraits.desc }}>
            Seven days, seven readings. What you noticed is kept in your Journal. Your learning path in Learn goes on from here, one step at a time.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="button" onClick={() => navigate('/learn')} className={`h-11 rounded-[22px] px-6 font-medium transition-opacity hover:opacity-90 ${TYPE.body}`} style={{ background: theme.reading.cta, color: theme.reading.ctaText }}>
              Continue in Learn
            </button>
            <button type="button" onClick={hide} className={`text-white/60 underline-offset-4 hover:text-white hover:underline ${TYPE.small}`}>
              Done
            </button>
          </div>
        </>
      ) : p.waiting ? (
        <>
          <p className={`flex items-start gap-2.5 ${TYPE.bodyL}`} style={{ color: theme.portraits.desc }}>
            <span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full" style={{ background: theme.rhythms.boxOn }}>
              <Check />
            </span>
            Today’s reading is done. Day {i + 1}, “{day.title},” will be ready tomorrow.
          </p>
          <button type="button" onClick={() => open(i)} className={`self-start text-white/60 underline-offset-4 hover:text-white hover:underline ${TYPE.small}`}>
            Read ahead: {ref(day.book, day.chapter)}
          </button>
        </>
      ) : (
        <>
          <p className={`${TYPE.bodyL}`} style={{ color: theme.portraits.desc }}>
            {day.why}
          </p>
          <p className={`${TYPE.body} text-white/85`}>
            <span className="font-medium text-white">Look for: </span>
            {day.lookFor}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="button" onClick={() => open(i)} className={`h-11 rounded-[22px] px-6 font-medium transition-opacity hover:opacity-90 ${TYPE.body}`} style={{ background: theme.reading.cta, color: theme.reading.ctaText }}>
              Read {ref(day.book, day.chapter)}
            </button>
            <span className={`${TYPE.small} text-white/55`}>About 5 minutes</span>
          </div>
        </>
      )}
      {!p.finished && (
        <button type="button" onClick={hide} className={`self-start text-white/45 underline-offset-4 hover:text-white/80 hover:underline ${TYPE.small}`}>
          Hide this week
        </button>
      )}
    </section>
  );
}

/** The first week, offered again when "Start here" has gone before they began it */
export function HomeFirstWeekOffer({ theme, persona, onBegin, onDecline }: { theme: HomeTheme; persona: PersonaId; onBegin: () => void; onDecline: () => void }) {
  const copy = firstStepsFor(persona);
  if (!copy) return null;
  return (
    <section data-testid="home-first-week-offer" className="flex w-full flex-col gap-4 overflow-hidden rounded-[28px] border px-[30px] py-7 max-sm:px-5" style={{ background: theme.constellation.bg, borderColor: theme.card.border }}>
      <p className={`${TYPE.label} text-white/75`}>Whenever you’re ready</p>
      <h3 className={TYPE.heading} style={{ color: theme.card.title }}>
        {copy.week.title}
      </h3>
      <p className={TYPE.bodyL} style={{ color: theme.portraits.desc }}>
        {copy.week.intro}
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button
          type="button"
          onClick={() => {
            startFirstWeek(persona);
            onBegin();
          }}
          className={`h-11 rounded-[22px] px-6 font-medium transition-opacity hover:opacity-90 ${TYPE.body}`}
          style={{ background: theme.reading.cta, color: theme.reading.ctaText }}
        >
          Begin the week
        </button>
        <button
          type="button"
          onClick={() => {
            declineFirstWeek();
            onDecline();
          }}
          className={`text-white/60 underline-offset-4 hover:text-white hover:underline ${TYPE.small}`}
        >
          No thanks
        </button>
      </div>
    </section>
  );
}
