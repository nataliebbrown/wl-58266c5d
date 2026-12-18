import { useCallback, useEffect, useState } from 'react';
import { useExperience } from '@/lib/experience';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Sparkles, X } from 'lucide-react';
import { graduateHome, isStepDone, lastDayOfStartHere, markVisited, type BeginnerPlan, type BeginnerStep, type PersonaId } from '@/lib/home/beginner';
import { startFirstWeek } from '@/lib/home/firstSteps';
import { getSessions } from '@/lib/studyMethods/sessions';
import { Check } from './homeIcons';
import { TYPE, type HomeTheme } from './homeTheme';

/** Ask another Home card to do something (open the intention editor, start a practice, focus Sophia) */
export function homeEvent(name: 'home:edit-intention' | 'home:start-practice' | 'home:ask-sophia' | 'home:focus-sophia', detail?: string) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

/** The beginner's "Start here" card: three first steps, chosen for who they are */
export function HomeStartHere({ theme, plan, onGraduate, firstWeek }: { theme: HomeTheme; plan: BeginnerPlan; onGraduate: () => void; firstWeek?: { persona: PersonaId; title: string } }) {
  // Which step's "Why?" is open
  const [openWhy, setOpenWhy] = useState<string | null>(null);
  const navigate = useNavigate();
  const [, setVersion] = useState(0);
  // Closing it, or its second day (it steps aside on the third: src/lib/home/beginner.ts)
  const dismiss = () => {
    graduateHome();
    onGraduate();
  };
  const [lastDay] = useState(() => lastDayOfStartHere());
  const refresh = useCallback(() => setVersion(v => v + 1), []);

  // Steps are done elsewhere (a reading, a prayer, a question), so re-check when anything changes
  useEffect(() => {
    const events = ['focus', 'storage', 'home:progress'];
    events.forEach(e => window.addEventListener(e, refresh));
    const id = window.setInterval(refresh, 4000);
    return () => {
      events.forEach(e => window.removeEventListener(e, refresh));
      window.clearInterval(id);
    };
  }, [refresh]);

  const done = plan.steps.map(isStepDone);
  const doneCount = done.filter(Boolean).length;
  const { gentle } = useExperience();
  const allDone = doneCount === plan.steps.length;
  const r = theme.rhythms;

  const go = (step: BeginnerStep) => {
    switch (step.kind) {
      case 'read':
        // A first reading opens with its guide beside it
        return navigate('/bible', { state: { initialReference: { book: step.book, chapter: step.chapter }, ...(step.guide ? { firstSteps: step.guide } : {}) } });
      case 'sophia':
        return homeEvent(step.prompt ? 'home:ask-sophia' : 'home:focus-sophia', step.prompt);
      case 'practice':
        return homeEvent('home:start-practice', step.practiceId);
      case 'plan':
        return navigate('/reading');
      case 'study': {
        // Guided study opens in the Bible's study pane, on the step's passage; a study already started there reopens
        const at = step.book && step.chapter ? { book: step.book, chapter: step.chapter } : undefined;
        const started = step.methodId && at ? getSessions().find(s => s.methodId === step.methodId && s.status === 'in-progress' && s.passage.book === at.book && s.passage.chapter === at.chapter) : undefined;
        const guided = started ? { sessionId: started.id } : step.methodId ? { methodId: step.methodId } : {};
        return navigate('/bible', { state: { ...(at ? { initialReference: at } : {}), guided } });
      }
      case 'intention':
        return homeEvent('home:edit-intention');
      case 'insight':
        return homeEvent('home:focus-sophia');
      case 'visit':
        markVisited(step.path);
        return navigate(step.path, step.state ? { state: step.state } : undefined);
    }
  };

  return (
    <section className="flex w-full flex-col gap-5 overflow-hidden rounded-[28px] border px-[30px] py-7 max-sm:px-5" style={{ background: theme.constellation.bg, borderColor: theme.card.border }}>
      {/* Their second day: the card says it'll step aside tomorrow, so its going isn't a surprise */}
      {lastDay && (
        <p data-testid="start-here-last-day" className={`-mx-1 -mt-1 flex items-start gap-2.5 rounded-2xl px-4 py-3 ${TYPE.small}`} style={{ background: 'rgba(255,255,255,0.08)', color: theme.portraits.desc }}>
          <Sparkles className="mt-0.5 size-4 shrink-0 text-white/80" />
          <span>
            <span className="font-medium text-white">You’re getting the hang of it.</span> This card was just here to help you get started, so it’ll step aside tomorrow. Everything it pointed to stays right here on Home.
          </span>
        </p>
      )}
      <div className="flex w-full flex-col gap-[15px]">
        {/* Says what this card is: a few first steps, gone once they've settled in */}
        <div className="-mb-2 flex items-center justify-between gap-3">
          <span className={TYPE.label} style={{ color: theme.portraits.desc, opacity: 0.8 }}>
            First steps
          </span>
          <button type="button" onClick={dismiss} className="-mr-2 -mt-1 rounded-full p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-white" aria-label="Close first steps">
            <X className="size-4" />
          </button>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className={TYPE.heading} style={{ color: theme.card.title }}>
            {allDone ? (firstWeek ? 'You’ve taken your first steps' : 'You’ve found your footing') : plan.title}
          </h3>
          {!gentle && (
            <span className={`shrink-0 ${TYPE.small}`} style={{ color: theme.portraits.desc, opacity: 0.75 }}>
              {doneCount} of {plan.steps.length}
            </span>
          )}
        </div>
        <p className={TYPE.bodyL} style={{ color: theme.portraits.desc }}>
          {allDone ? (firstWeek ? 'Ready for a little more? Seven short readings, one a day, about five minutes each.' : 'Everything else on Home is ready whenever you are.') : plan.intro}
        </p>
        <span className="h-px w-full" style={{ background: theme.card.divider }} />
      </div>

      <ul className={`flex flex-col ${plan.steps.some(s => s.tag) ? 'gap-6' : 'gap-4'}`}>
        {plan.steps.map((step, i) => (
          <li key={step.id}>
            <button type="button" onClick={() => go(step)} className="group flex w-full items-start gap-3.5 text-left">
              <span className="mt-px flex size-[28px] shrink-0 items-center justify-center rounded-full border" style={{ background: done[i] ? r.boxOn : 'transparent', borderColor: r.boxBorder }}>
                {done[i] ? <Check /> : <span className={`${TYPE.small} text-white/70`}>{i + 1}</span>}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-px text-white">
                {step.tag && (
                  <span className={`mb-0.5 ${TYPE.label}`} style={{ color: theme.portraits.desc, opacity: 0.8 }}>
                    {step.tag}
                    {step.time && <span className="font-normal normal-case tracking-normal">{`  ·  ${step.time}`}</span>}
                  </span>
                )}
                <span className={`font-medium ${TYPE.bodyL} ${done[i] ? 'line-through decoration-white/40 opacity-60' : ''}`}>{step.label}</span>
                <span className={`${TYPE.small}`} style={{ color: theme.portraits.desc, opacity: done[i] ? 0.6 : 0.9 }}>
                  {step.why ?? step.detail}
                </span>
              </span>
              {!done[i] && <ChevronRight className="mt-1 size-4 shrink-0 text-white/50 group-hover:text-white" />}
            </button>
            {/* New to all this: why it matters and how, and questions to start with */}
            {(step.more || step.examples) && (
              <div className="ml-[42px] mt-1.5 flex flex-col gap-2">
                {step.more && (
                  <button
                    type="button"
                    aria-expanded={openWhy === step.id}
                    onClick={() => setOpenWhy(o => (o === step.id ? null : step.id))}
                    className={`self-start font-medium underline-offset-4 hover:underline ${TYPE.small}`}
                    style={{ color: theme.card.title, opacity: 0.85 }}
                  >
                    {openWhy === step.id ? 'Less' : 'Why this?'}
                  </button>
                )}
                {openWhy === step.id && (
                  <div className={`flex flex-col gap-1.5 rounded-2xl px-4 py-3 ${TYPE.small}`} style={{ background: 'rgba(255,255,255,0.06)', color: theme.portraits.desc }}>
                    <p>{step.more}</p>
                    {step.how && <p className="text-white/85">{step.how}</p>}
                  </div>
                )}
                {step.examples && (
                  <div className="flex flex-wrap gap-2">
                    {step.examples.map(x => (
                      <button key={x.label} type="button" onClick={() => homeEvent('home:ask-sophia', x.prompt)} className={`rounded-full border border-white/20 px-3 py-1 text-white/85 transition-colors hover:border-white/45 hover:text-white ${TYPE.small}`}>
                        {x.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>

      {allDone && firstWeek ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <button
            type="button"
            onClick={() => {
              startFirstWeek(firstWeek.persona);
              graduateHome();
              onGraduate();
            }}
            className={`h-11 rounded-[22px] px-6 font-medium transition-opacity hover:opacity-90 ${TYPE.body}`}
            style={{ background: theme.reading.cta, color: theme.reading.ctaText }}
          >
            Begin {firstWeek.title.toLowerCase().startsWith('your') ? firstWeek.title.replace(/^Your/, 'your') : firstWeek.title.replace(/^A/, 'a')}
          </button>
        </div>
      ) : allDone ? (
        <button
          type="button"
          onClick={() => {
            graduateHome();
            onGraduate();
          }}
          className={`h-11 self-start rounded-[22px] px-6 font-medium transition-opacity hover:opacity-90 ${TYPE.body}`}
          style={{ background: theme.reading.cta, color: theme.reading.ctaText }}
        >
          Show everything
        </button>
      ) : null}
    </section>
  );
}
