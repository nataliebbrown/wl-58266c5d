// ============ Follow a guided study: Sophia sets it up ============
//
// Where "Follow a guided study" leads. Two questions (how much time, and what to study), then
// Sophia's pick of a method with why it suits them, and the study opens in the Bible already started,
// with the study tour. Finishing it saves it to their Journal (leaders can copy it for their group).

import { lazy, Suspense, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { DarkModeContext } from "@/components/layout/DarkModeContext";
import { TYPE } from "@/components/home/homeTheme";
import { getQuizData } from "@/lib/onboardingState";
import { getActivePlan, getPlanDay, getTodayPlanDay } from "@/lib/readingPlan";
import { STUDY_METHODS, getMethod } from "@/lib/studyMethods/methods";
import { queueTour } from "@/lib/tours";
import { queueReadingTour } from "@/lib/reading/readingStart";
import type { BibleReference } from "@/lib/bibleApi";
import {
  TIMES,
  passageName,
  readPassage,
  suggestMethod,
  suggestPassage,
  type Minutes,
} from "@/lib/study/studyStart";

const NoiseOrb = lazy(() => import("@/components/NoiseOrb"));

type Step = "time" | "passage" | "method";

export default function StudyStart() {
  const navigate = useNavigate();
  const quiz = useMemo(() => getQuizData(), []);
  const answers = {
    background: quiz?.spiritualBackground,
    style: quiz?.learningStyle,
    community: quiz?.communityPreference,
    season: quiz?.currentSeason,
  };

  const [step, setStep] = useState<Step>("time");
  const [minutes, setMinutes] = useState<Minutes>(20);

  // What to study: today's reading (on a plan), Sophia's suggestion, or their own
  const today = useMemo(() => {
    const p = getActivePlan();
    const day = p ? getPlanDay(p.planId, getTodayPlanDay(p).day) : undefined;
    return day?.chapters[0]
      ? { book: day.chapters[0].book, chapter: day.chapters[0].chapter }
      : null;
  }, []);
  const suggested = useMemo(() => suggestPassage(answers), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [choice, setChoice] = useState<"today" | "suggested" | "own">(
    today ? "today" : "suggested",
  );
  const [own, setOwn] = useState("");
  const ownRef = readPassage(own);
  const passage: BibleReference | null =
    choice === "today"
      ? today
      : choice === "suggested"
        ? suggested.ref
        : ownRef;

  const pick = useMemo(() => suggestMethod(answers, minutes), [minutes]); // eslint-disable-line react-hooks/exhaustive-deps
  const [methodId, setMethodId] = useState<string | null>(null);
  const method = getMethod(methodId ?? pick.id)!;

  const begin = () => {
    if (!passage) return;
    // The study opens already started, with the study tour; Home's tour waits for them
    queueTour("guided-study");
    queueReadingTour(false);
    navigate("/bible", {
      state: { initialReference: passage, guided: { methodId: method.id } },
    });
  };

  return (
    <DarkModeContext.Provider value>
      <div
        className="dark fixed inset-0 overflow-y-auto text-white"
        style={{
          background:
            "radial-gradient(ellipse at 50% 0%, #2c3a40 0%, #1b2329 45%, #0f1417 100%)",
        }}
      >
        <div className="mx-auto flex min-h-full max-w-[720px] flex-col px-5 pb-6 pt-6 sm:px-8">
          <header className="flex items-center justify-between gap-3">
            <p className={`${TYPE.label} text-white/70`}>
              Follow a guided study
            </p>
            <button
              type="button"
              onClick={() => {
                queueReadingTour(false);
                navigate("/dashboard");
              }}
              className={`rounded-full bg-white/10 px-3.5 py-1.5 text-white/85 hover:bg-white/15 ${TYPE.small}`}
            >
              Not now, take me Home
            </button>
          </header>

          {/* Sophia and the question, centered in the space below the header */}
          <div className="flex flex-1 flex-col justify-center py-10">
            <div className="flex flex-col items-center text-center">
              <Suspense
                fallback={<div className="size-16 rounded-full bg-white/10" />}
              >
                <NoiseOrb
                  size={64}
                  preset="white"
                  noiseIntensity={0.3}
                  speed={0.6}
                />
              </Suspense>
            </div>

            <AnimatePresence mode="wait">
              {/* ---------- How much time ---------- */}
              {step === "time" && (
                <motion.section
                  key="time"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-6 flex flex-col items-center text-center"
                >
                  <h1 className={TYPE.display}>How much time do you have?</h1>
                  <p className={`${TYPE.bodyL} mt-2 text-white/70`}>
                    I’ll pick a way to study that fits.
                  </p>
                  <div
                    role="radiogroup"
                    aria-label="Time"
                    className="mt-8 grid w-full max-w-[520px] grid-cols-3 gap-3"
                  >
                    {TIMES.map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="radio"
                        aria-checked={minutes === m}
                        onClick={() => setMinutes(m)}
                        className={`rounded-[22px] border px-3 py-5 transition-colors ${minutes === m ? "border-white bg-white/15" : "border-white/15 bg-white/[0.05] hover:border-white/40"}`}
                      >
                        <span className="block font-playfair text-[34px] leading-none">
                          {m}
                        </span>
                        <span
                          className={`${TYPE.small} mt-1 block text-white/70`}
                        >
                          minutes
                        </span>
                      </button>
                    ))}
                  </div>
                  <Next onClick={() => setStep("passage")} />
                </motion.section>
              )}

              {/* ---------- What to study ---------- */}
              {step === "passage" && (
                <motion.section
                  key="passage"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-6 flex flex-col items-center"
                >
                  <h1 className={`${TYPE.display} text-center`}>
                    What would you like to study?
                  </h1>
                  <div
                    role="radiogroup"
                    aria-label="Passage"
                    className="mt-8 flex w-full max-w-[560px] flex-col gap-3"
                  >
                    {today && (
                      <Option
                        on={choice === "today"}
                        onClick={() => setChoice("today")}
                        title={`Today’s reading: ${passageName(today)}`}
                        detail="From your reading plan."
                      />
                    )}
                    <Option
                      on={choice === "suggested"}
                      onClick={() => setChoice("suggested")}
                      title={`${passageName(suggested.ref)}`}
                      detail={suggested.why}
                      tag="Sophia’s suggestion"
                    />
                    <div
                      className={`rounded-[22px] border px-5 py-4 transition-colors ${choice === "own" ? "border-white bg-white/15" : "border-white/15 bg-white/[0.05]"}`}
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={choice === "own"}
                        onClick={() => setChoice("own")}
                        className={`block w-full text-left font-medium ${TYPE.bodyL}`}
                      >
                        A passage of your own
                      </button>
                      <input
                        value={own}
                        onFocus={() => setChoice("own")}
                        onChange={(e) => setOwn(e.target.value)}
                        placeholder="Like John 3 or Psalm 23"
                        aria-label="Your passage"
                        className={`mt-2 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-white outline-none placeholder:text-white/35 focus:border-white/40 ${TYPE.body}`}
                      />
                      {choice === "own" && own.trim() && !ownRef && (
                        <p className={`${TYPE.small} mt-1.5 text-white/60`}>
                          Type a book and chapter, like Romans 8.
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-6 flex w-full max-w-[560px] items-center justify-between">
                    <Back onClick={() => setStep("time")} />
                    <Next
                      onClick={() => setStep("method")}
                      disabled={!passage}
                      inline
                    />
                  </div>
                </motion.section>
              )}

              {/* ---------- Sophia's pick ---------- */}
              {step === "method" && passage && (
                <motion.section
                  key="method"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-6 flex flex-col items-center"
                >
                  <p className={`${TYPE.label} text-white/60`}>
                    {passageName(passage)} · {minutes} minutes
                  </p>
                  <h1 className={`${TYPE.display} mt-2 text-center`}>
                    Here’s how I’d study it
                  </h1>
                  <div className="mt-7 w-full max-w-[560px] rounded-[26px] border border-white/15 bg-white/[0.06] p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-playfair text-[28px] leading-tight">
                          {method.name}
                        </p>
                        <p className={`${TYPE.small} mt-0.5 text-white/65`}>
                          {method.tagline} · {method.minutes}
                        </p>
                      </div>
                      {method.id === pick.id && (
                        <span
                          className={`shrink-0 rounded-full bg-white/90 px-2.5 py-0.5 ${TYPE.label} text-[#111]`}
                        >
                          Sophia’s pick
                        </span>
                      )}
                    </div>
                    <p className={`${TYPE.bodyL} mt-3 text-white/85`}>
                      {method.id === pick.id
                        ? pick.why
                        : `Best for ${method.bestFor}.`}
                    </p>
                    <ol className="mt-4 flex flex-col gap-1.5">
                      {method.steps.map((s, i) => (
                        <li
                          key={s.id}
                          className={`flex items-center gap-2.5 ${TYPE.body} text-white/80`}
                        >
                          <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-white/30 text-[11px]">
                            {i + 1}
                          </span>
                          {s.title}
                        </li>
                      ))}
                    </ol>
                    <button
                      type="button"
                      onClick={begin}
                      className={`mt-6 flex h-11 items-center gap-2 rounded-[22px] bg-white px-6 font-medium text-[#111] hover:opacity-90 ${TYPE.body}`}
                    >
                      Start the study <ArrowRight className="size-4" />
                    </button>
                  </div>
                  <p className={`${TYPE.small} mt-6 text-white/60`}>
                    Or choose a different way to study:
                  </p>
                  <div className="mt-2 flex max-w-[560px] flex-wrap justify-center gap-2">
                    {STUDY_METHODS.filter((m) => m.id !== method.id).map(
                      (m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMethodId(m.id)}
                          className={`rounded-full border border-white/20 px-3 py-1 text-white/80 hover:border-white/50 hover:text-white ${TYPE.small}`}
                        >
                          {m.name}
                        </button>
                      ),
                    )}
                  </div>
                  <div className="mt-6 w-full max-w-[560px]">
                    <Back onClick={() => setStep("passage")} />
                  </div>
                </motion.section>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </DarkModeContext.Provider>
  );
}

function Option({
  on,
  onClick,
  title,
  detail,
  tag,
}: {
  on: boolean;
  onClick: () => void;
  title: string;
  detail: string;
  tag?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={`flex items-start gap-3 rounded-[22px] border px-5 py-4 text-left transition-colors ${on ? "border-white bg-white/15" : "border-white/15 bg-white/[0.05] hover:border-white/40"}`}
    >
      <span
        className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border ${on ? "border-white bg-white text-[#111]" : "border-white/40"}`}
      >
        {on && <Check className="size-3" strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className={`font-medium ${TYPE.bodyL}`}>{title}</span>
          {tag && (
            <span
              className={`rounded-full bg-white/15 px-2 py-0.5 ${TYPE.label} text-white/85`}
            >
              {tag}
            </span>
          )}
        </span>
        <span className={`${TYPE.small} mt-0.5 block text-white/70`}>
          {detail}
        </span>
      </span>
    </button>
  );
}

function Next({
  onClick,
  disabled,
  inline,
}: {
  onClick: () => void;
  disabled?: boolean;
  inline?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${inline ? "" : "mt-8"} flex h-11 items-center gap-2 rounded-[22px] bg-white px-6 font-medium text-[#111] hover:opacity-90 disabled:opacity-30 ${TYPE.body}`}
    >
      Next <ArrowRight className="size-4" />
    </button>
  );
}

function Back({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-1.5 text-white/70 hover:text-white ${TYPE.body}`}
    >
      <ArrowLeft className="size-4" /> Back
    </button>
  );
}
