import { useCallback, useEffect, useState } from 'react';
import { useExperience } from '@/lib/experience';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { graduateHome, isStepDone, markVisited, type BeginnerPlan, type BeginnerStep } from '@/lib/home/beginner';
import { getSessions } from '@/lib/studyMethods/sessions';
import { Check } from './homeIcons';
import { TYPE, type HomeTheme } from './homeTheme';

/** Ask another Home card to do something (open the intention editor, start a practice, focus Sophia) */
export function homeEvent(name: 'home:edit-intention' | 'home:start-practice' | 'home:ask-sophia' | 'home:focus-sophia', detail?: string) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

/** The beginner's "Start here" card: three first steps, chosen for who they are */
export function HomeStartHere({ theme, plan, onGraduate }: { theme: HomeTheme; plan: BeginnerPlan; onGraduate: () => void }) {
  const navigate = useNavigate();
  const [, setVersion] = useState(0);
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
        return navigate('/bible', { state: { initialReference: { book: step.book, chapter: step.chapter } } });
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
      <div className="flex w-full flex-col gap-[15px]">
        {/* Says what this card is: a few first steps, gone once they've settled in */}
        <span className={`-mb-2 ${TYPE.label}`} style={{ color: theme.portraits.desc, opacity: 0.8 }}>
          First steps
        </span>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className={TYPE.heading} style={{ color: theme.card.title }}>
            {allDone ? 'You’ve found your footing' : plan.title}
          </h3>
          {!gentle && (
            <span className={`shrink-0 ${TYPE.small}`} style={{ color: theme.portraits.desc, opacity: 0.75 }}>
              {doneCount} of {plan.steps.length}
            </span>
          )}
        </div>
        <p className={TYPE.bodyL} style={{ color: theme.portraits.desc }}>
          {allDone ? 'Everything else on Home is ready whenever you are.' : plan.intro}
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
                  {step.detail}
                </span>
              </span>
              {!done[i] && <ChevronRight className="mt-1 size-4 shrink-0 text-white/50 group-hover:text-white" />}
            </button>
          </li>
        ))}
      </ul>

      {allDone ? (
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
      ) : (
        <button
          type="button"
          onClick={() => {
            graduateHome();
            onGraduate();
          }}
          className={`self-start text-white/60 underline-offset-4 hover:text-white hover:underline ${TYPE.small}`}
        >
          I’ve been here before. Show me everything
        </button>
      )}
    </section>
  );
}
