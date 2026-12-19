// ============ Living whole on Home ============
//
// HomeWholenessInvite: on their check-in day (and the couple of days after), a quiet invitation
// to bring the week before God. Before that, it asks once which day suits them (onboarding doesn't),
// and, for people who were here before onboarding asked, which part of life first.
//
// HomeWholeness: the optional card (off unless chosen in Edit Home): this week's focus, the
// flower from their last check-in, and one practice for the week.

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flower2 } from 'lucide-react';
import { AREAS, ALL_AREAS, type AreaId } from '@/lib/wholeness/areas';
import { DAY_NAMES, WHOLENESS_EVENT, checkInDue, checkThisWeek, currentFocus, getChecks, getWholenessProfile, setWholenessProfile, skipThisWeek } from '@/lib/wholeness/weekly';
import { WholenessFlower } from '@/components/wholeness/WholenessFlower';
import { WholenessCheckIn, practiceFor } from '@/components/wholeness/WholenessCheckIn';
import { usePracticeRunner } from '@/components/rhythm/usePracticeRunner';
import { createPortal } from 'react-dom';
import { focusLabel } from '@/lib/wholeness/plan';
import { CardHeading } from './HomeCards';
import { TYPE, type HomeTheme } from './homeTheme';

/** Re-render when their wholeness changes */
function useWholenessVersion() {
  const [v, setV] = useState(0);
  useEffect(() => {
    const on = () => setV(x => x + 1);
    window.addEventListener(WHOLENESS_EVENT, on);
    return () => window.removeEventListener(WHOLENESS_EVENT, on);
  }, []);
  return v;
}

const chip = (on: boolean) => `rounded-full border px-3.5 py-1.5 transition-colors ${TYPE.small} ${on ? 'border-white bg-white font-medium text-black' : 'border-white/25 text-white/85 hover:bg-white/10'}`;

export function HomeWholenessInvite({ theme }: { theme: HomeTheme }) {
  useWholenessVersion();
  const [open, setOpen] = useState(false);
  const profile = getWholenessProfile();
  // Chosen in onboarding: straight to the day
  const [focus, setFocus] = useState<AreaId | null>(profile.focus ?? null);
  const c = theme.constellation;
  const card = 'flex w-full flex-col gap-4 overflow-hidden rounded-[28px] border px-[30px] pb-7 pt-7 max-sm:px-5';
  const style = { background: c.bg, borderColor: theme.card.border };

  // Asked once: which day (and which part of life, if onboarding didn't ask)
  if (profile.day === undefined && !profile.asked) {
    return (
      <section data-testid="home-wholeness-setup" className={card} style={style}>
        <CardHeading theme={theme} gap={16} icon={<Flower2 size={22} strokeWidth={1.55} color={c.icon} />} title="Living whole" />
        <p className={`font-serif italic ${TYPE.bodyL}`} style={{ color: theme.card.title }}>
          “Jesus grew in wisdom and stature, and in favor with God and man.” <span className={`not-italic font-sans ${TYPE.small} opacity-70`}>Luke 2:52</span>
        </p>
        {!focus ? (
          <>
            <p className={TYPE.body} style={{ color: theme.portraits.desc }}>
              As you grow in knowing Him, which part of your life would you most like God’s help with right now?
            </p>
            <div className="flex flex-wrap gap-2">
              {ALL_AREAS.map(a => (
                <button key={a} type="button" className={chip(false)} onClick={() => setFocus(a)}>
                  {AREAS[a].choice}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className={TYPE.body} style={{ color: theme.portraits.desc }}>
              Once a week, you can bring every part of your life before God. It takes about two minutes. Which day suits you?
            </p>
            <div className="flex flex-wrap gap-2">
              {DAY_NAMES.map((d, i) => (
                <button key={d} type="button" className={chip(false)} onClick={() => setWholenessProfile({ focus, day: i, asked: true })}>
                  {d}
                </button>
              ))}
            </div>
          </>
        )}
        <button type="button" onClick={() => setWholenessProfile({ asked: true })} className={`self-start text-white/60 hover:text-white ${TYPE.small}`}>
          Not now
        </button>
      </section>
    );
  }

  // Once they've checked in the invitation goes, but the check-in stays open (in the same place) until they finish it
  return (
    <>
    {checkInDue() && (
    <section data-testid="home-wholeness-invite" className={card} style={style}>
      <CardHeading theme={theme} gap={16} icon={<Flower2 size={22} strokeWidth={1.55} color={c.icon} />} title="Your week with God" action={{ label: 'Begin', onClick: () => setOpen(true) }} />
      <div className="flex items-center gap-5">
        <WholenessFlower check={getChecks()[0] ?? null} size={72} label={false} />
        <p className={TYPE.body} style={{ color: theme.portraits.desc }}>
          “Search me, O God, and know my heart.” Two minutes to bring every part of your life before Him, and choose where you’d like His help this week.
        </p>
      </div>
      <button type="button" onClick={() => skipThisWeek()} className={`self-start text-white/60 hover:text-white ${TYPE.small}`}>
        Not this week
      </button>
    </section>
    )}
    {open && <WholenessCheckIn onClose={() => setOpen(false)} />}
    </>
  );
}

/** The optional Living whole card (Edit Home) */
export function HomeWholeness({ theme }: { theme: HomeTheme }) {
  useWholenessVersion();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { begin, players } = usePracticeRunner(() => {});
  const c = theme.constellation;
  const check = checkThisWeek();
  const last = check ?? getChecks()[0] ?? null;
  const focus = currentFocus();
  const practice = focus ? practiceFor(focus) : undefined;
  return (
    <section data-testid="home-wholeness" className="flex w-full flex-col gap-5 overflow-hidden rounded-[28px] border px-[30px] pb-7 pt-7 max-sm:px-5" style={{ background: c.bg, borderColor: theme.card.border }}>
      <CardHeading
        theme={theme}
        gap={16}
        icon={<Flower2 size={22} strokeWidth={1.55} color={c.icon} />}
        title="Living whole"
        action={{ label: 'Your wholeness ↗', onClick: () => navigate('/journal', { state: { tab: 'checkins' } }) }}
      />
      <div className="flex items-center gap-6 max-sm:flex-col max-sm:items-start">
        <WholenessFlower check={last} size={104} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          {focus ? (
            <>
              <p className={`${TYPE.label}`} style={{ color: theme.portraits.desc }}>
                {focusLabel()}
              </p>
              <p className={`font-serif ${TYPE.title}`} style={{ color: theme.card.title }}>
                {AREAS[focus].name}
              </p>
              <p className={`italic ${TYPE.small}`} style={{ color: theme.portraits.desc }}>
                “{AREAS[focus].verse.text}” {AREAS[focus].verse.ref}
              </p>
            </>
          ) : (
            <p className={TYPE.body} style={{ color: theme.portraits.desc }}>
              Bring every part of your life before God, and choose where you’d like His help this week.
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            {!check && (
              <button type="button" onClick={() => setOpen(true)} className={`rounded-full bg-white px-4 py-1.5 font-medium text-black hover:opacity-90 ${TYPE.small}`}>
                Check in for the week
              </button>
            )}
            {practice && (
              <button type="button" onClick={() => begin(practice)} className={`rounded-full border border-white/25 px-4 py-1.5 text-white hover:bg-white/10 ${TYPE.small}`}>
                {practice.name}
              </button>
            )}
          </div>
        </div>
      </div>
      {open && <WholenessCheckIn onClose={() => setOpen(false)} />}
      {createPortal(players, document.body)}
    </section>
  );
}
