// ============ A journey: a few days or weeks with God ============

import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ShieldCheck } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import { GuidedPracticePlayer } from '@/components/today/GuidedPracticePlayer';
import { AREAS } from '@/lib/wholeness/areas';
import { JOURNEYS_EVENT, allDays, answerSafety, completeDay, dayAnswers, dayKey, dayPractice, getJourney, journeyState, nextDay, nextOpensTomorrow, pendingSafety, progressOf, saveDayWriting, startJourney, stopJourney } from '@/lib/wholeness/journeys';
import type { GuidedPractice } from '@/lib/today/guided';

/** Where Back goes: where they came from (Learn's short paths, Home), else Practices */
const BACK_TO: Record<string, string> = { '/learn': 'Learn', '/dashboard': 'Home', '/practices': 'Practices' };

export default function Journey() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const back = from && BACK_TO[from] ? from : '/practices';
  const journey = getJourney(id);
  const [, setV] = useState(0);
  useEffect(() => {
    const on = () => setV(x => x + 1);
    window.addEventListener(JOURNEYS_EVENT, on);
    return () => window.removeEventListener(JOURNEYS_EVENT, on);
  }, []);
  const [running, setRunning] = useState<{ practice: GuidedPractice; part: string; index: number } | null>(null);
  const [answers, setAnswers] = useState<Record<number, boolean>>({});
  const [confirmStop, setConfirmStop] = useState(false);

  if (!journey)
    return (
      <div className="flex h-full items-center justify-center text-foreground/60">
        <button type="button" onClick={() => navigate(back)}>This journey isn’t here. Back to {BACK_TO[back]}</button>
      </div>
    );

  const progress = progressOf(journey.id);
  const days = allDays(journey);
  // Before they begin, the next day is the first
  const next = nextDay(journey, progress ?? { startedAt: '', done: [], safety: {} });
  const safety = progress || journey.safety ? pendingSafety(journey, progress) : null;
  const redirected = progress && Object.entries(progress.safety).find(([, v]) => v === 'redirected');
  const redirectScreen = redirected ? (redirected[0] === 'journey' ? journey.safety : journey.parts.find(p => p.id === redirected[0])?.safety) : undefined;
  const alternative = redirectScreen?.redirect.alternative ? getJourney(redirectScreen.redirect.alternative) : undefined;
  // Finished: every day they could walk (a part set aside for safety counts as complete)
  const state = journeyState(journey, progress);
  const finished = state === 'finished';
  // One new day per calendar day: a day done today, the next opens tomorrow
  const waiting = !finished && !!next && nextOpensTomorrow(journey, progress);

  const openDay = (part: (typeof journey.parts)[number], index: number) => {
    // A day being walked (not a finished journey's day reopened) means the journey has begun
    if (!finished) startJourney(journey.id);
    setRunning({ practice: dayPractice(journey, part, index), part: part.id, index });
  };

  const begin = () => {
    // Marks day 1 begun (answering the safety questions alone isn't beginning)
    const d = nextDay(journey, progressOf(journey.id) ?? { startedAt: '', done: [], safety: {} });
    if (d) openDay(d.part, d.index);
  };

  const submitSafety = () => {
    if (!safety) return;
    const anyYes = safety.screen.questions.some((_, i) => answers[i]);
    answerSafety(journey.id, safety.part, anyYes ? 'redirected' : 'ok');
    setAnswers({});
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-auto">
        <div className="max-w-2xl mx-auto px-4 sm:px-8 py-8 sm:py-12" data-testid="journey-page">
          <button type="button" onClick={() => navigate(back)} className="inline-flex items-center gap-1.5 text-sm text-foreground/50 hover:text-foreground mb-5">
            <ArrowLeft className="w-4 h-4" /> {BACK_TO[back]}
          </button>
          <p className="text-xs uppercase tracking-[0.18em] text-foreground/45 mb-2">
            {AREAS[journey.area].name === 'Your walk with God' ? 'Know God' : AREAS[journey.area].name} · {days.length} {days.length === 1 ? 'day' : 'days'} · about {journey.minutesPerDay} min a day
          </p>
          <h2 className="text-2xl font-semibold text-foreground mb-3">{journey.name}</h2>
          <p className="text-foreground/60 leading-relaxed mb-8 whitespace-pre-line">{journey.intro}</p>

          {/* Safety questions first */}
          {safety && !redirected && (
            <section className="mb-8 rounded-3xl border border-border/50 bg-foreground/[0.025] px-6 py-6" data-testid="journey-safety">
              <p className="flex items-center gap-2 text-[15px] font-semibold text-foreground/90">
                <ShieldCheck className="size-4 text-hl-green" /> {safety.screen.title}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-foreground/60">{safety.screen.intro}</p>
              <ul className="mt-4 flex flex-col gap-2.5">
                {safety.screen.questions.map((q, i) => (
                  <li key={q} className="flex items-center justify-between gap-3 text-sm text-foreground/80">
                    <span>{q}</span>
                    <span className="flex shrink-0 gap-1" role="radiogroup" aria-label={q}>
                      {[true, false].map(v => (
                        <button
                          key={String(v)}
                          type="button"
                          role="radio"
                          aria-checked={answers[i] === v}
                          onClick={() => setAnswers(a => ({ ...a, [i]: v }))}
                          className={`rounded-full px-3 py-1 text-xs transition-colors ${answers[i] === v ? 'bg-foreground text-background' : 'border border-foreground/15 text-foreground/65 hover:bg-foreground/[0.05]'}`}
                        >
                          {v ? 'Yes' : 'No'}
                        </button>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={safety.screen.questions.some((_, i) => answers[i] === undefined)}
                onClick={submitSafety}
                className="mt-5 rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background hover:opacity-90 disabled:opacity-40"
              >
                Continue
              </button>
            </section>
          )}

          {/* Redirected: kindly, with another way */}
          {redirectScreen && (
            <section className="mb-8 rounded-3xl border border-border/50 bg-foreground/[0.025] px-6 py-6" data-testid="journey-redirect">
              <p className="leading-relaxed text-foreground/80 whitespace-pre-line">{redirectScreen.redirect.message}</p>
              {redirectScreen.redirect.resources && (
                <ul className="mt-3 list-disc pl-5 text-sm text-foreground/65 space-y-1">
                  {redirectScreen.redirect.resources.map(r => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
              {alternative && (
                <button type="button" onClick={() => navigate(`/practices/journey/${alternative.id}`, { state: { from: back } })} className="mt-5 rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background hover:opacity-90">
                  Try “{alternative.name}” instead
                </button>
              )}
            </section>
          )}

          {!safety && !finished && next && waiting && (
            <p className="mb-10 text-sm text-foreground/60" data-testid="journey-waiting">
              Day {next.number} opens tomorrow. Let today’s sink in.
            </p>
          )}
          {!safety && !finished && next && !waiting && (
            <button type="button" onClick={begin} className="mb-10 rounded-full bg-foreground px-6 py-2.5 text-sm font-medium text-background hover:opacity-90" data-testid="journey-begin">
              {progress && progress.done.length ? `Continue: day ${next.number}` : 'Begin day 1'}
            </button>
          )}
          {finished && <p className="mb-10 rounded-2xl bg-foreground/[0.04] px-5 py-4 font-serif text-lg italic leading-relaxed text-foreground/80">{journey.closing}</p>}

          {/* The days */}
          {journey.parts.map(part => (
            <section key={part.id} className="mb-8">
              {journey.parts.length > 1 && (
                <div className="mb-2">
                  <p className="text-[15px] font-semibold text-foreground/85">{part.name}</p>
                  <p className="text-[13px] text-foreground/50">{part.intro}</p>
                </div>
              )}
              <ol className="flex flex-col">
                {part.days.map((day, i) => {
                  const done = progress?.done.includes(dayKey(part, i));
                  // Safety questions come first: no day can be opened around them (or after a redirect)
                  const isNext = next?.part.id === part.id && next.index === i && !safety && !redirected && !waiting;
                  const number = days.find(d => d.part.id === part.id && d.index === i)!.number;
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        disabled={!done && !isNext}
                        onClick={() => openDay(part, i)}
                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${isNext ? 'bg-foreground/[0.06]' : 'hover:bg-foreground/[0.03]'} disabled:cursor-default disabled:hover:bg-transparent`}
                      >
                        <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs ${done ? 'bg-hl-green/20 text-hl-green' : 'border border-foreground/15 text-foreground/50'}`}>
                          {done ? <Check className="size-3.5" /> : number}
                        </span>
                        <span className={`text-[14px] ${done || isNext ? 'text-foreground/85' : 'text-foreground/45'}`}>{day.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}

          {progress && (
            <div className="border-t border-foreground/10 pt-5 text-sm">
              {confirmStop ? (
                <span className="flex flex-wrap items-center gap-3 text-foreground/65">
                  {state === 'underway' ? 'Stop this journey? You can begin again any time.' : finished ? 'Start this journey again? Your finished days stay in your journal.' : 'Start again? Your answers will be cleared.'}
                  <button type="button" onClick={() => (stopJourney(journey.id), setConfirmStop(false))} className="rounded-full border border-foreground/20 px-3 py-1 text-foreground/80 hover:bg-foreground/[0.05]">
                    {state === 'underway' ? 'Stop' : 'Start again'}
                  </button>
                  <button type="button" onClick={() => setConfirmStop(false)} className="text-foreground/50 hover:text-foreground">
                    {state === 'underway' ? 'Keep going' : finished ? 'Cancel' : 'Keep'}
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmStop(true)} className="text-foreground/50 hover:text-foreground">
                  {state === 'underway' ? 'Stop this journey' : 'Start again'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      <AnimatePresence>
        {running && (
          <GuidedPracticePlayer
            key={running.practice.name}
            practice={running.practice}
            // What they write is kept as they write: one journal entry for the day
            initialAnswers={dayAnswers(journey, journey.parts.find(p => p.id === running.part)!, running.index)}
            onAnswers={answers => saveDayWriting(journey, journey.parts.find(p => p.id === running.part)!, running.index, answers)}
            onClose={done => {
              const part = journey.parts.find(p => p.id === running.part)!;
              if (done) completeDay(journey, part, running.index);
              setRunning(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
