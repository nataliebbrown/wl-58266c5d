import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, ChevronDown, HandHeart } from "lucide-react";
import { CrisisModal } from "@/components/chat/CrisisModal";
import { CheckInMonth } from "@/components/checkin/CheckInMonth";
import { getQuizData, setQuizData } from "@/lib/onboardingState";
import { GOD_PLACES, getCheckIns } from "@/lib/checkin/checkin";
import { markSeasonAsked, seasonAsk } from "@/lib/checkin/overTime";
import {
  HEART_AREAS,
  prayerFor,
  shapeOf,
  skippedToday,
  todaysCheckIn,
} from "@/lib/checkin/checkin";
import { FEELINGS } from "@/lib/start/startAnywhere";
import { breathForToday } from "@/lib/home/comfort";
import { homeEvent } from "./HomeStartHere";
import { TYPE, type HomeTheme } from "./homeTheme";

const PRACTICE: Record<string, string> = {
  meditate: "A minute to breathe",
  pray: "Pray",
  gratitude: "Gratitude",
  examen: "Evening Examen",
};
const refLabel = (book: string, chapter: number) =>
  `${book === "Psalms" ? "Psalm" : book} ${chapter}`;

/** Today's check-in on Home: how they are, a passage and a practice for it, and (once reviewed) a prayer */
export function HomeHeartToday({
  theme,
  onCheckIn,
}: {
  theme: HomeTheme;
  onCheckIn: () => void;
}) {
  const navigate = useNavigate();
  const [, setV] = useState(0);
  useEffect(() => {
    const on = () => setV((v) => v + 1);
    window.addEventListener("checkin:changed", on);
    return () => window.removeEventListener("checkin:changed", on);
  }, []);
  const [crisis, setCrisis] = useState(false);
  const [prayerOpen, setPrayerOpen] = useState(false);
  const [month, setMonth] = useState(false);
  // Weeks of check-ins that suggest their season has changed: Sophia asks, gently
  const [ask, setAsk] = useState(() => seasonAsk(getQuizData()?.currentSeason));
  const [askedNote, setAskedNote] = useState<string | null>(null);
  const answerAsk = (yes: boolean) => {
    markSeasonAsked();
    if (yes && ask) {
      setQuizData({ ...getQuizData(), currentSeason: ask.yes.season as never });
      setAskedNote("Done. You can change your season any time in Settings.");
    }
    setAsk(null);
  };
  const hasHistory = getCheckIns().length > 0;
  const monthLink = hasHistory && (
    <button
      type="button"
      onClick={() => setMonth(true)}
      className={`text-white/60 underline-offset-4 hover:text-white hover:underline ${TYPE.small}`}
    >
      Your month
    </button>
  );
  const extras = (
    <>
      {ask && (
        <div
          className="flex flex-col gap-3 rounded-2xl bg-white/[0.08] px-4 py-3.5"
          data-testid="season-ask"
        >
          <p className={`${TYPE.body} text-white`}>{ask.text}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => answerAsk(true)}
              className={`rounded-full bg-white px-3.5 py-1.5 font-medium text-[#111] hover:opacity-90 ${TYPE.small}`}
            >
              {ask.yes.label}
            </button>
            <button
              type="button"
              onClick={() => answerAsk(false)}
              className={`rounded-full border border-white/30 px-3.5 py-1.5 text-white/85 hover:bg-white/10 ${TYPE.small}`}
            >
              {ask.no}
            </button>
          </div>
        </div>
      )}
      {askedNote && (
        <p className={`${TYPE.small} text-white/70`}>{askedNote}</p>
      )}
      {month && <CheckInMonth onClose={() => setMonth(false)} />}
    </>
  );
  const shape = shapeOf(todaysCheckIn());
  // Never squeezed by the column (Your rhythm below scrolls instead)
  const card =
    "flex w-full shrink-0 flex-col gap-4 overflow-hidden rounded-[28px] border px-[30px] py-6 max-sm:px-5";
  const style = {
    background: theme.constellation.bg,
    borderColor: theme.card.border,
  };

  // Skipped today: a quiet way back in
  if (!shape) {
    if (!skippedToday()) return null;
    return (
      <section data-testid="home-heart-today" className={card} style={style}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className={`${TYPE.bodyL}`} style={{ color: theme.card.title }}>
            How are you today?
          </p>
          <span className="flex items-center gap-4">
            {monthLink}
            <button
              type="button"
              onClick={onCheckIn}
              className={`self-start rounded-full border border-white/30 px-4 py-1.5 font-medium text-white hover:bg-white/10 ${TYPE.body}`}
            >
              Check in
            </button>
          </span>
        </div>
        {extras}
      </section>
    );
  }

  const feeling = FEELINGS.find((f) => f.id === shape.feeling);
  const passage = feeling?.passages[0];
  const prayer = prayerFor(shape);
  const start = () => {
    if (shape.practice === "meditate")
      return navigate("/meditate", { state: { catalogId: breathForToday() } });
    homeEvent("home:start-practice", shape.practice);
  };

  return (
    <section data-testid="home-heart-today" className={card} style={style}>
      <div className="flex items-center justify-between gap-3">
        <p className={`${TYPE.label} text-white/75`}>Today</p>
        {monthLink}
      </div>
      {extras}
      {/* Their two answers: a dot for the heart, a star for where they are with God (as in the month view) */}
      <div className="flex flex-col gap-1.5">
        <p className={`flex items-center gap-2.5 ${TYPE.body}`}>
          <span
            className="size-2.5 shrink-0 rounded-full"
            style={{ background: HEART_AREAS[shape.heart.area].colour }}
          />
          <span style={{ color: theme.portraits.desc }}>Heart</span>
          <span className="font-medium text-white">{shape.heart.word}</span>
        </p>
        <p className={`flex items-center gap-2.5 ${TYPE.body}`}>
          <svg viewBox="0 0 24 24" className="size-3 shrink-0" aria-hidden>
            <path
              d="M12 1.5l3 7.5 8 .6-6.1 5.2 1.9 7.7L12 18.3l-6.8 4.2 1.9-7.7L1 9.6l8-.6z"
              fill={GOD_PLACES[shape.god.place].colour}
            />
          </svg>
          <span style={{ color: theme.portraits.desc }}>With God</span>
          <span className="font-medium text-white">{shape.god.word}</span>
        </p>
      </div>
      {passage && feeling && (
        <button
          type="button"
          onClick={() =>
            navigate("/bible", {
              state: {
                initialReference: {
                  book: passage.book,
                  chapter: passage.chapter,
                },
                startWith: {
                  label: "A passage for today",
                  title: refLabel(passage.book, passage.chapter),
                  about: passage.line,
                },
              },
            })
          }
          className="group flex items-center gap-3 rounded-2xl bg-white/[0.06] px-4 py-3 text-left transition-colors hover:bg-white/[0.1]"
        >
          <BookOpen className="size-4 shrink-0 text-white/70" />
          <span className="min-w-0 flex-1">
            <span
              className={`block ${TYPE.label}`}
              style={{ color: theme.portraits.desc }}
            >
              A passage for today
            </span>
            <span className={`block font-medium text-white ${TYPE.body}`}>
              {refLabel(passage.book, passage.chapter)}
            </span>
            <span
              className={`block ${TYPE.small}`}
              style={{ color: theme.portraits.desc }}
            >
              {passage.line}
            </span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-white/50 group-hover:text-white" />
        </button>
      )}
      {/* A prayer for where they are, for when they want it */}
      {prayer && (
        <div className="rounded-2xl bg-white/[0.06]">
          <button
            type="button"
            onClick={() => setPrayerOpen((o) => !o)}
            aria-expanded={prayerOpen}
            className="flex w-full items-center gap-3 px-4 py-3 text-left"
          >
            <HandHeart className="size-4 shrink-0 text-white/70" />
            <span className={`flex-1 font-medium text-white ${TYPE.body}`}>
              A prayer for today
            </span>
            <ChevronDown
              className={`size-4 shrink-0 text-white/50 transition-transform ${prayerOpen ? "rotate-180" : ""}`}
            />
          </button>
          {prayerOpen && (
            <p
              className="px-4 pb-4 font-playfair text-[16px] italic leading-relaxed"
              style={{ color: theme.card.title }}
            >
              {prayer}
            </p>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={start}
          className={`h-10 rounded-[20px] px-5 font-medium transition-opacity hover:opacity-90 ${TYPE.body}`}
          style={{
            background: theme.reading.cta,
            color: theme.reading.ctaText,
          }}
        >
          Try today: {PRACTICE[shape.practice]}
        </button>
        <button
          type="button"
          onClick={onCheckIn}
          className={`text-white/60 underline-offset-4 hover:text-white hover:underline ${TYPE.small}`}
        >
          Check in again
        </button>
        {shape.care && (
          <button
            type="button"
            onClick={() => setCrisis(true)}
            className={`text-white/75 underline underline-offset-4 hover:text-white ${TYPE.small}`}
          >
            Need someone to talk to?
          </button>
        )}
      </div>
      <CrisisModal open={crisis} onOpenChange={setCrisis} level="low" />
    </section>
  );
}
