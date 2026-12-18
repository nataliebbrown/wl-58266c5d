import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getTimePeriod, useTimePeriod } from '@/lib/timeAwareness';
import { SearchOverlay } from '@/components/search/SearchOverlay';
import { DashboardTour } from '@/components/onboarding-tour/DashboardTour';
import { getQuizData, markFullyOnboarded, shouldShowWelcomeDashboard } from '@/lib/onboardingState';
import { getCurriculumForUser } from '@/lib/curriculum/composeCurriculum';
import { findLessonPosition, getCurrentOrFirstLessonId, getCurriculumProgress, getProgressPercentage } from '@/lib/curriculum/curriculumProgress';
import { bestEcho, type Echo } from '@/lib/patterns/data';
import { formatDay, getActivePlan, getPlanDay, getTodayPlanDay, isPlanFinished, syncPlanWithReading, type PlanDayState } from '@/lib/readingPlan';
import { passageTitle } from '@/lib/home/passageFocus';
import { getSessions, passageLabel } from '@/lib/studyMethods/sessions';
import { getMethod } from '@/lib/studyMethods/methods';
import { dateKey } from '@/lib/activityLog';
import { BIBLE_BOOKS, getReadingHistory, type BibleReference } from '@/lib/bibleApi';
import { getInsightCount, getTopThemes } from '@/lib/insights';
import { getBookFocus, getDayVerse, parseFocusRef } from '@/lib/home/bookFocus';
import { beginnerPlanFor, daysWithUs, forPassage, isBeginner, personaFor, recordVisitDay } from '@/lib/home/beginner';
import { CARD_INFO, EDIT_HINT_AFTER_DAYS, LAYOUT_EVENT, adaptOn, baseCenter, climbers, editHintSeen, getLayout, markEditHintSeen, noteTap, presetLayout, resolveLayout, saveLayout, suggestedCenter, usageScores, type CardId, type CenterId, type Layout, type LeftId } from '@/lib/home/layout';
import { EditBar, EditHomeButton, EditTiles, HiddenTray, LockedTile } from './HomeEditor';
import { getActivities } from '@/lib/activityLog';
import { chaptersReadToday, getPractice, getRhythm, isPracticeDone, orderForTime, scriptureReadToday, weekDots } from '@/lib/today/practices';
import { TASTES, clearRhythmTour, peekRhythmTour } from '@/lib/today/rhythmStart';
import { bigStoryAvailable } from '@/lib/reading/bigStory';
import { clearReadingTour, peekReadingTour } from '@/lib/reading/readingStart';
import { clearTalkTour, firstConversationAvailable, peekTalkTour } from '@/lib/sophia/firstConversation';
import { formatTime, getTimes, nextUp as nextByTime } from '@/lib/today/rhythmTimes';
import { HomeHeader } from './HomeHeader';
import { HomeSophia, type SophiaReflection } from './HomeSophia';
import { HomeRhythm } from './HomeRhythm';
import { HomeIntention } from './HomeIntention';
import { HomeBackdrop } from './HomeBackdrop';
import { HomeWeek } from './HomeWeek';
import { HomeStartHere, homeEvent } from './HomeStartHere';
import { HomeFirstWeek, HomeFirstWeekOffer } from './HomeFirstWeek';
import { HomeInstallNote } from './HomeInstallNote';
import { HomeHeartToday } from './HomeHeartToday';
import { DailyCheckIn } from '@/components/checkin/DailyCheckIn';
import { shapeOf, skippedToday, todaysCheckIn } from '@/lib/checkin/checkin';
import { firstStepsFor, firstWeekOffered, getFirstWeek, withFirstSteps } from '@/lib/home/firstSteps';
import { HomeJournal } from './HomeJournal';
import { HomeWord } from './HomeWord';
import { HomeWholeness, HomeWholenessInvite } from './HomeWholeness';
import { HomeTimeWalk } from './HomeTimeWalk';
import { HomeBreathe } from './HomeBreathe';
import { HomeDeeper } from './HomeDeeper';
import { HomeCommunity, HomeLead } from './HomeLead';
import { experienceFor, useExperience } from '@/lib/experience';
import { breathForToday, comfortForToday, questionsForToday, type ComfortPassage } from '@/lib/home/comfort';
import { DiscoveryHero, DiscoveryJourney, DiscoveryTeach, DiscoveryThread } from './HomeDiscovery';
import { DISCOVERIES, discoveryById, getFirstPassage, journeyDay, pickedFirstPassageToday, setFirstPassage, wantsTeaching } from '@/lib/home/discoveries';
import { HomeNextSteps } from './HomeNextSteps';
import { DEEP_DIVE_PLAN } from '@/lib/home/deepDivePlan';
import { StartChooser } from './StartChooser';
import { TourBanner, readTourOffer, writeTourOffer } from './TourBanner';
import { answersFrom, type StartId } from '@/lib/home/startingPoints';
import { PageTour } from '@/components/onboarding-tour/PageTour';
import { getMoments } from '@/lib/constellation/light';
import { TOURS, queueTour } from '@/lib/tours';
import { Constellation, ContinueReading, ContinueStudy, CurriculumGauge, TodaysReading, type ContinueInfo, type TodayReading } from './HomeCards';
import { DAWN, DAY, DUSK, HILLS, NIGHT, TYPE, homeTimeFor, type HomeTheme, type HomeTime } from './homeTheme';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { useFooterReveal } from '@/components/layout/useFooterReveal';

/** Figma frame size */
const DESIGN_W = 1846;
/** Below this the page scrolls; above it the side columns fit the viewport */
const MIN_DESIGN_H = 780;
/** Below this the Figma three-column canvas gets too small to read */
const DESKTOP_MIN = 1280;
/** Two columns from here up to DESKTOP_MIN; one column below */
const TABLET_MIN = 1024;
/** The canvas never shrinks below 80%, so text stays readable on smaller laptops */
const MIN_ZOOM = 0.8;
/** Side columns and the gaps beside the reading column, in design pixels */
const SIDE_W = 400;
const COLUMN_GAP = 40;
/** Side columns run to the bottom of the viewport, leaving this much room */
const SIDE_BOTTOM = 32;
/** From the divider under the greeting down to the tops of the columns */
const DIVIDER_GAP = 40;
/** Once scrolled, cards soften as they meet the divider instead of cutting off */
const TOP_FADE_MASK = 'linear-gradient(to bottom, transparent 0, #000 28px)';
const TOP_FADE = { maskImage: TOP_FADE_MASK, WebkitMaskImage: TOP_FADE_MASK };

const short = (book: string) => (book === 'Psalms' ? 'Psalm' : book);

/** The current hour, re-checked every minute */
function useHour() {
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const id = window.setInterval(() => setHour(new Date().getHours()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return hour;
}

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const onResize = () => setVp(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return vp;
}

// ============ Data ============

/** The first-time plan with today's comfort passage in place of its first reading */
function withComfort(plan: ReturnType<typeof beginnerPlanFor>, c: ComfortPassage, invite: string): ReturnType<typeof beginnerPlanFor> {
  return {
    ...plan,
    firstReading: { book: c.book, chapter: c.chapter, title: c.title, invite },
    // Today's passage in place of the first reading (and not its guide, which is for that passage)
    steps: plan.steps.map(st => (st.kind === 'read' ? { ...st, label: `Read ${c.label}`, detail: c.title, book: c.book, chapter: c.chapter, why: undefined, more: undefined, how: undefined, guide: undefined } : st)),
  };
}

function useHomeData(night: boolean, beginner: boolean, previewPersona: string | null, previewFresh: boolean) {
  const navigate = useNavigate();
  const { period } = useTimePeriod();
  // ?persona=believer_going_deeper previews Home as that profile
  const saved = getQuizData();
  const quiz = useMemo(() => (previewPersona ? { ...saved, spiritualBackground: previewPersona } : saved), [JSON.stringify(saved), previewPersona]); // eslint-disable-line react-hooks/exhaustive-deps
  // First-time readers get steps and a first reading chosen for who they are
  // A hard season: today's passage to rest in; a season of questions: Scripture that asks them too.
  // Wherever Home mentions a first reading, it's this one.
  const daily = experienceFor(quiz).dailyPassage;
  const gentle = !!daily;
  const comfort = daily === 'questions' ? questionsForToday() : comfortForToday();
  const dailyInvite = daily === 'questions' ? 'Scripture asks hard questions too. You’re in good company.' : 'A short passage to rest in. There’s no rush.';
  // New to faith, or exploring: each step says why and how (drafts until reviewed: src/lib/home/firstSteps.ts)
  const firstPlan = withFirstSteps(beginnerPlanFor(quiz.spiritualBackground), personaFor(quiz.spiritualBackground));
  const starter = gentle ? withComfort(firstPlan, comfort, dailyInvite) : firstPlan;
  const curriculum = useMemo(() => getCurriculumForUser(quiz), [quiz]);
  const percent = getProgressPercentage(curriculum);
  // The lesson they were on (only once they've started), for "Continue: …"
  const resumeLesson = useMemo(() => {
    const progress = getCurriculumProgress();
    if (!progress.currentLessonId && progress.completedLessons.length === 0) return null;
    const id = getCurrentOrFirstLessonId(curriculum);
    const pos = id ? findLessonPosition(curriculum, id) : null;
    if (!pos) return null;
    return curriculum.phases[pos.phaseIndex].modules[pos.moduleIndex].sections[pos.sectionIndex].lessons[pos.lessonIndex].title ?? null;
  }, [curriculum]);
  // A few words beside the path: what it is (before they start), or where they are in it
  const pathContext = useMemo(() => {
    const all = curriculum.phases.flatMap(ph => ph.modules.flatMap(m => m.sections.flatMap(sec => sec.lessons.map(l => ({ id: l.id, module: m.title })))));
    const progress = getCurriculumProgress();
    const done = all.filter(x => progress.completedLessons.includes(x.id)).length;
    const current = all.find(x => x.id === getCurrentOrFirstLessonId(curriculum));
    return progress.currentLessonId || done > 0
      ? { about: current ? `You’re in “${current.module}.”` : 'You’re on your way.', meta: `${done} of ${all.length} lessons done` }
      : { about: curriculum.description, meta: `${all.length} lessons, one step at a time` };
  }, [curriculum]);

  // Today's reading
  // ?beginner=1 previews a brand-new reader, so any saved reading plan is ignored
  // Chapters read in the Bible count toward the plan (a day is read once all its chapters are)
  const plan = previewFresh ? null : (syncPlanWithReading(), getActivePlan());
  // A day finished today stays today's (done) until tomorrow
  const todayPlan = plan ? getTodayPlanDay(plan) : undefined;
  const planDay = plan && todayPlan && (!isPlanFinished(plan) || todayPlan.doneToday) ? getPlanDay(plan.planId, todayPlan.day) : undefined;
  const firstChapter = planDay?.chapters[0];
  const lastChapter = planDay?.chapters[planDay.chapters.length - 1];
  const todayFocus = getBookFocus(firstChapter?.book ?? 'John');
  // The title is about God in this very passage (not the whole book)
  const todayTitle = firstChapter ? passageTitle(firstChapter.book, firstChapter.chapter, lastChapter?.book, lastChapter?.chapter) : undefined;
  const verse = getDayVerse(night);
  // Read today? The same answer the rhythm's "Read Scripture" gives
  const readChapters = chaptersReadToday();
  const readNow = scriptureReadToday();
  const names = readChapters.map(c => c.label);
  const readList = names.length > 3 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : names.length === 3 ? `${names[0]}, ${names[1]}, and ${names[2]}` : names.join(' and ');
  const doneNote = readChapters.length ? `You read ${readList} today.` : 'You’ve read Scripture today.';
  // After reading without a plan: on to the chapter after the last one read
  const lastRead = readChapters.at(-1);
  const nextChapter = lastRead
    ? (() => {
        const b = BIBLE_BOOKS.find(x => x.name === lastRead.book);
        if (b && lastRead.chapter < b.chapters) return { book: lastRead.book, chapter: lastRead.chapter + 1 };
        const nb = BIBLE_BOOKS[BIBLE_BOOKS.findIndex(x => x.name === lastRead.book) + 1];
        return nb ? { book: nb.name, chapter: 1 } : { book: lastRead.book, chapter: lastRead.chapter };
      })()
    : null;
  const comfortToday: TodayReading = {
    label: 'FOR TODAY',
    title: comfort.title,
    invite: dailyInvite,
    passages: comfort.label,
    ...(readNow ? { done: true, doneNote } : { cta: 'Read it' }),
  };
  const today: TodayReading = gentle && !planDay ? comfortToday : planDay
    ? {
        day: planDay.day,
        done: !!todayPlan?.doneToday,
        title: todayTitle ?? todayFocus?.title ?? 'Today’s reading',
        passages: formatDay(planDay).replace(/ · /g, '  ·  '),
        minutes: planDay.chapters.length * 4,
      }
    : plan
      ? { title: 'You’ve read the whole Bible', passages: 'Start again, or choose a new plan', verse }
      : beginner
        ? {
            label: 'YOUR FIRST READING',
            title: starter.firstReading.title,
            invite: starter.firstReading.invite,
            passages: `${short(starter.firstReading.book)} ${starter.firstReading.chapter}`,
            ...(readNow && nextChapter
              ? { done: true, doneNote, cta: `Keep reading: ${short(nextChapter.book)} ${nextChapter.chapter}` }
              : { cta: 'Start reading' }),
          }
        : readNow
          ? { title: 'The God who speaks', verse, done: true, doneNote, ...(nextChapter ? { cta: `Keep reading: ${short(nextChapter.book)} ${nextChapter.chapter}` } : {}) }
          : { title: 'The God who speaks', verse };
  const startReading = () => {
    // A hard season without a plan: today's passage to rest in
    if (gentle && !planDay && !readNow) return navigate('/bible', { state: { initialReference: { book: comfort.book, chapter: comfort.chapter, verse: comfort.verse } } });
    // Read today without a plan: carry on from the last chapter
    if (!plan && readNow && nextChapter) return navigate('/bible', { state: { initialReference: nextChapter } });
    if (!plan && beginner) return navigate('/bible', { state: { initialReference: { book: starter.firstReading.book, chapter: starter.firstReading.chapter } } });
    if (!plan || !planDay) return navigate('/reading');
    const state: PlanDayState = { planId: plan.planId, day: planDay.day };
    navigate('/bible', { state: { initialReference: { book: planDay.chapters[0].book, chapter: planDay.chapters[0].chapter }, planDay: state } });
  };

  // Continue reading
  const last = getReadingHistory()[0];
  const lastBook = BIBLE_BOOKS.find(b => b.name === last?.book);
  const lastFocus = last ? getBookFocus(last.book) : undefined;
  let next: string | undefined;
  if (last && lastBook) {
    if (last.chapter < lastBook.chapters) next = `${short(last.book)} ${last.chapter + 1}`;
    else {
      const following = BIBLE_BOOKS[BIBLE_BOOKS.indexOf(lastBook) + 1];
      next = following ? `${short(following.name)} 1` : undefined;
    }
  }
  const sameAsToday = last && firstChapter && last.book === firstChapter.book;
  const continueInfo: ContinueInfo =
    last && lastBook
      ? {
          reference: `${short(last.book)} ${last.chapter}`,
          title: sameAsToday ? `${short(last.book)} ${last.chapter}` : (passageTitle(last.book, last.chapter) ?? lastFocus?.title ?? `${short(last.book)} ${last.chapter}`),
          subtitle: 'Pick up where you left off',
          progress: last.chapter / lastBook.chapters,
          progressCaption: `Chapter ${last.chapter} of ${lastBook.chapters}`,
          next,
        }
      : { reference: 'John 1', title: 'The Word who became flesh', subtitle: 'A good place to begin: meet Jesus in John', progress: 0, progressCaption: 'Chapter 1 of 21', next: 'John 2' };
  const resume = () => navigate('/bible', { state: { initialReference: last ? { book: last.book, chapter: last.chapter } : { book: 'John', chapter: 1 } } });

  // Sophia's reflection follows today's reading
  // Every persona gets the same Home (today's reading on top). The discovery-led Home that went with the
  // old going-deeper welcome letter is retired; their discoveries open from "Go deeper in a familiar passage".
  const discovery = undefined as ReturnType<typeof discoveryById>;
  const firstReading = beginner && !plan ? (discovery ? { book: discovery.walkthrough.book, chapter: discovery.walkthrough.chapter } : starter.firstReading) : undefined;
  const reflectionBook = firstChapter?.book ?? firstReading?.book ?? last?.book ?? 'John';
  const reflectionFocus = getBookFocus(reflectionBook);
  const parsed = reflectionFocus ? parseFocusRef(reflectionFocus.ref) : null;
  // The book's key verse only when it's in today's passage; otherwise the passage itself
  const keyVerseInToday =
    !!parsed && !!firstChapter && parsed.book === firstChapter.book && parsed.chapter >= firstChapter.chapter && parsed.chapter <= (lastChapter?.book === parsed.book ? lastChapter.chapter : firstChapter.chapter);
  const todayPlace = planDay ? formatDay(planDay) : undefined;
  const reflection: SophiaReflection | null = discovery
    ? { place: discovery.reflection.place, text: discovery.reflection.text, ref: discovery.reflection.cite.label, goTo: discovery.reflection.cite.ref, title: discovery.thread.title }
    : planDay && firstChapter && todayTitle && !keyVerseInToday
    ? {
        place: todayPlace!,
        text: `In ${todayPlace}, watch for ${todayTitle.replace(/^The /, 'the ')}.`,
        ref: todayPlace!,
        goTo: { book: firstChapter.book, chapter: firstChapter.chapter } as BibleReference,
        title: todayTitle,
      }
    : reflectionFocus
    ? {
        place: todayPlace ?? (firstReading ? `${short(firstReading.book)} ${firstReading.chapter}` : short(reflectionBook)),
        text: reflectionFocus.reflection,
        ref: reflectionFocus.ref,
        goTo: parsed ? ({ book: parsed.book, chapter: parsed.chapter, verse: parsed.verse, endVerse: parsed.endVerse } as BibleReference) : null,
        title: reflectionFocus.title,
      }
    : null;

  // Constellation
  const insightCount = getInsightCount();
  const topTheme = getTopThemes(1)[0]?.theme ?? 'Faithfulness';

  // Did they read any Scripture today (a plan day, or a chapter in the Bible)?
  const readToday = getActivities().some(e => e.type === 'reading' && dateKey(e.at) === dateKey(new Date()));
  // A guided study left part-way: the most recent one, to pick up from Home
  const openStudy = getSessions()
    .filter(s => s.status === 'in-progress')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const study = openStudy && getMethod(openStudy.methodId)
    ? {
        title: `${getMethod(openStudy.methodId)!.name} · ${openStudy.person ? `${openStudy.person} · ` : ''}${passageLabel(openStudy.passage)}`,
        detail: `Step ${openStudy.stepIndex + 1} of ${getMethod(openStudy.methodId)!.steps.length} · ${getMethod(openStudy.methodId)!.steps[openStudy.stepIndex]?.title ?? ''}`,
        open: () => navigate('/bible', { state: { initialReference: { book: openStudy.passage.book, chapter: openStudy.passage.chapter }, guided: { sessionId: openStudy.id } } }),
      }
    : undefined;
  const studyToday = () =>
    firstChapter && navigate('/bible', { state: { initialReference: { book: firstChapter.book, chapter: firstChapter.chapter }, guided: {} } });
  // What Sophia knows about their day
  const day = { place: todayPlace ?? (firstReading ? `${short(firstReading.book)} ${firstReading.chapter}` : undefined), title: todayTitle, readToday, planDone: !!todayPlan?.doneToday };

  // What has something in it yet (the beginner view hides the rest)
  const has = {
    history: !!last,
    week: weekDots(getActivities()).some(d => d.active),
  };

  return { quiz, starter, firstReading, discovery, has, curriculum, percent, resumeLesson, pathContext, today, startReading, continueInfo, resume, reflection, insightCount, topTheme, study, day, studyToday, chapters: planDay?.chapters };
}

// ============ Page ============

export function HomeDashboard() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const vp = useViewport();

  // Alpine at dawn, Sunrise Sage through the day, Dusk Coast at sunset, Evening Valley at night.
  // Preview with ?home=dawn, ?home=day, ?home=dusk, ?home=night or ?home=hills (alternate morning).
  const hour = useHour();
  const forced = params.get('home');
  const time: HomeTime = forced === 'dawn' || forced === 'day' || forced === 'dusk' || forced === 'night' ? forced : forced === 'hills' ? 'day' : homeTimeFor(hour);
  const night = time === 'night' || time === 'dusk';
  const theme: HomeTheme = forced === 'hills' ? HILLS : { dawn: DAWN, day: DAY, dusk: DUSK, night: NIGHT }[time];
  // Beginner view until they graduate; preview with ?beginner=1 or ?beginner=0
  const [graduated, setGraduated] = useState(false);
  const forcedBeginner = params.get('beginner');
  // Today counts as a day with us (the Start here card steps aside on the third)
  useState(() => recordVisitDay());
  const beginner = !graduated && (forcedBeginner === '1' || (forcedBeginner !== '0' && isBeginner()));
  const data = useHomeData(night, beginner, params.get('persona'), forcedBeginner === '1');
  // The first week: offered when the first steps are done, shown once begun
  const persona = personaFor(data.quiz.spiritualBackground);
  const weekCopy = firstStepsFor(persona);
  const [weekOffer, setWeekOffer] = useState(() => firstWeekOffered(persona));
  const firstWeekOffer = weekCopy ? { persona, title: weekCopy.week.title } : undefined;
  const [firstWeekOn, setFirstWeekOn] = useState(() => {
    const w = getFirstWeek();
    return !!w && !w.dismissed;
  });
  useEffect(() => {
    if (graduated) setFirstWeekOn(!!getFirstWeek() && !getFirstWeek()?.dismissed);
  }, [graduated]);
  // How Home adapts to their answers (re-rendered when the answers change in Settings)
  useExperience();
  const exp = experienceFor(data.quiz);
  // Once today's reading is done: where it connects across the Bible
  const [echo, setEcho] = useState<Echo | null>(null);
  // (pattern-lovers see it before they read, as a way in)
  const echoKey = (data.today.done || exp.format === 'patterns') && data.chapters ? data.chapters.map(c => `${c.book}${c.chapter}`).join(',') : '';
  useEffect(() => {
    if (!echoKey || !data.chapters) return setEcho(null);
    let live = true;
    bestEcho(data.chapters).then(e => live && setEcho(e));
    return () => {
      live = false;
    };
  }, [echoKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const headerLook = { underline: theme.navUnderline, blur: theme.headerBlur, menuBg: theme.sophia.composerBg, menuBorder: theme.sophia.border };

  // The persona view takes over the whole welcome (Sophia's greeting steps aside)
  const [chooserFull, setChooserFull] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  // The footer slides in at the end of the page as the page area shrinks (nothing covered)
  const { rootRef: footerRoot, shown: footerShown } = useFooterReveal('home');

  const isDesktop = vp.w >= DESKTOP_MIN;

  const [tourActive, setTourActive] = useState(() => shouldShowWelcomeDashboard());

  // Every persona gets the same intro (Sophia's tour, in their own wording)
  const [firstPassage, setFirstPassageState] = useState(() => getFirstPassage());

  // ---- Where they'd like to begin (the end of the welcome) ----
  const answers = answersFrom(data.quiz);
  // The tour is offered with a banner once the welcome is done, never started for them
  const [tourOffer, setTourOfferState] = useState<'pending' | 'done' | null>(() => readTourOffer());
  const setTourOffer = (v: 'pending' | 'done') => {
    setTourOfferState(v);
    writeTourOffer(v);
  };
  const [tourRunning, setTourRunning] = useState(false);
  // Back from "Build a daily rhythm": the tour starts on their rhythm and ends with Sophia asking what's next
  const [rhythmTour, setRhythmTour] = useState(() => peekRhythmTour());
  useEffect(() => {
    if (!rhythmTour) return;
    clearRhythmTour();
    setTourOffer('done');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const rhythmTourParts = useMemo(() => {
    if (!rhythmTour) return null;
    const did = rhythmTour.practiceId;
    const nextTimed = nextByTime();
    const nextUp = orderForTime(getRhythm(), getTimePeriod()).find(p => p.id !== did && !isPracticeDone(p) && (p.kind === 'guided' || p.id === 'scripture' || p.id === 'meditate'));
    return {
      messages: {
        'rhythm-card': did
          ? `${TASTES[did]?.done ?? 'Done.'} It’s checked off here, and your practices are in the order of your day now, each at its time${nextTimed ? `: next is ${getPractice(nextTimed.id)?.name} at ${formatTime(nextTimed.at)}` : ''}. Tap any practice to start it, Times to move them, or Edit to change them. No streaks here, just time with Him.`
          : 'These are your practices, in the order of your day. Tap any practice to start it, Times to move them, or Edit to change them. No streaks here, just time with Him.',
      },
      ending: {
        text: did ? 'That’s a good start to your day. What would you like to do next?' : 'That’s Home. What would you like to do first?',
        choices: [
          ...(nextUp ? [{ label: TASTES[nextUp.id]?.next ?? nextUp.name, action: `practice:${nextUp.id}` }] : []),
          { label: 'Ask me something', action: 'sophia' },
          { label: 'Just look around', action: 'close' },
        ],
      },
    };
  }, [rhythmTour]);

  // Back from "Read through the Bible": the tour starts on today's reading and ends with Sophia asking what's next
  const [readingTour, setReadingTour] = useState(() => (peekRhythmTour() ? null : peekReadingTour()));
  // The daily check-in: once a day, a full moment before Home (skippable), unless a tour is waiting to play
  const [checkInOpen, setCheckInOpen] = useState(() => !tourActive && !todaysCheckIn() && !skippedToday() && !peekRhythmTour() && !peekReadingTour() && !peekTalkTour());
  const [checkInVersion, setCheckInVersion] = useState(0);
  useEffect(() => {
    const on = () => setCheckInVersion(v => v + 1);
    window.addEventListener('checkin:changed', on);
    return () => window.removeEventListener('checkin:changed', on);
  }, []);
  // A heavy heart today: a minute to breathe comes first
  const dayShape = useMemo(() => shapeOf(todaysCheckIn()), [checkInVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  // Back from "Talk with Sophia": the tour starts on her panel (and the first star, if they kept one)
  const [talkTour, setTalkTour] = useState(() => (peekRhythmTour() || peekReadingTour() ? null : peekTalkTour()));
  // Edit Home: their own arrangement of the cards (or today's suggested order), and whether they're editing it
  const [editing, setEditing] = useState(() => params.get('edit') === '1');
  // "Set an intention" (first steps) opens the intention card here, even though it starts hidden
  const [intentionOpen, setIntentionOpen] = useState(false);
  useEffect(() => {
    const open = () => setIntentionOpen(true);
    window.addEventListener('home:edit-intention', open);
    return () => window.removeEventListener('home:edit-intention', open);
  }, []);
  const [layout, setLayoutState] = useState<Layout>(() => getLayout());
  useEffect(() => {
    const on = () => setLayoutState(getLayout());
    window.addEventListener(LAYOUT_EVENT, on);
    return () => window.removeEventListener(LAYOUT_EVENT, on);
  }, []);
  // From Settings (?edit=1): open in Edit Home, without leaving the flag in the address
  useEffect(() => {
    if (params.get('edit') === '1') navigate('/dashboard', { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // After their first week: a one-time hint that Home can be arranged
  const [editHint, setEditHint] = useState(() => !editHintSeen() && daysWithUs() >= EDIT_HINT_AFTER_DAYS);
  const endEditHint = useCallback(() => {
    markEditHintSeen();
    setEditHint(false);
  }, []);
  useEffect(() => {
    if (!talkTour) return;
    clearTalkTour();
    setTourOffer('done');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!readingTour) return;
    clearReadingTour();
    setTourOffer('done');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const readingTourParts = useMemo(() => {
    if (!readingTour) return null;
    const plan = getActivePlan();
    const times = getTimes();
    const at = times.scripture !== undefined ? formatTime(times.scripture) : null;
    const read = plan ? getTodayPlanDay(plan) : null;
    const day = plan && read ? getPlanDay(plan.planId, read.day) : undefined;
    const passage = day?.chapters[0] ? `${day.chapters[0].book === 'Psalms' ? 'Psalm' : day.chapters[0].book} ${day.chapters[0].chapter}` : null;
    const done = readingTour.done && !!read?.doneToday;
    return {
      messages: {
        'scripture-card': done
          ? `Day ${read!.day} is done. Your reading lives here: each day, the next one is waiting for you. There are no dates or deadlines. Miss a day and you simply pick up where you left off.`
          : plan
            ? 'Your reading plan lives here: each day, the next reading is waiting for you. There are no dates or deadlines. Miss a day and you simply pick up where you left off.'
            : 'Today’s reading lives here. Choose a reading plan whenever you like, and each day’s reading will wait for you here.',
        'rhythm-card': `Read Scripture is part of your daily rhythm${at ? `, at ${at}` : ''}, and it checks itself off when you read. Tap Times to move it, or Edit to change your practices.`,
      },
      ending: {
        text: done ? 'You’ve begun. What would you like to do next?' : 'That’s Home. What would you like to do first?',
        choices:
          done && passage
            ? [
                { label: `Ask me about ${passage}`, action: `ask:Help me understand ${passage}. I just read it for the first time in my reading plan.` },
                { label: 'See the whole plan', action: 'reading' },
                { label: 'Just look around', action: 'close' },
              ]
            : [
                { label: plan ? 'See the whole plan' : 'Choose a reading plan', action: 'reading' },
                { label: 'Ask me something', action: 'sophia' },
                { label: 'Just look around', action: 'close' },
              ],
      },
    };
  }, [readingTour]);
  /** The welcome is over: Home from here on, with the tour offered */
  const finishWelcome = () => {
    markFullyOnboarded();
    setTourActive(false);
    if (tourOffer !== 'done') setTourOffer('pending');
  };
  // Tours that play right here on Home ("start wherever", your persona, your rhythm)
  const [homeTour, setHomeTour] = useState<'home' | 'rhythm' | null>(null);
  /** Begin where they chose, with Sophia's tour of the page they land on */
  const beginAt = (id: StartId | 'persona') => {
    finishWelcome();
    switch (id) {
      case 'deep-dive':
        // Three familiar passages picked for them (or one they love), then Sophia's discovery of it
        return navigate('/deeper');
      case 'plan':
        // The whole story first, then a plan, a pace and a time, and Day 1 (once the big story is reviewed)
        if (bigStoryAvailable()) return navigate('/story');
        queueTour('plan');
        return navigate('/reading');
      case 'guided-study':
        // Sophia asks the time and the passage, picks a method, and the study opens already started
        return navigate('/study-start');
      case 'sophia':
        // A first conversation: Sophia speaks first (once its opening lines are reviewed)
        if (firstConversationAvailable()) return navigate('/talk');
        queueTour('chat');
        return navigate('/chat');
      // Start wherever you like: type or browse, then into the Bible (or a question for Sophia)
      case 'anywhere':
        return navigate('/start');
      // Their persona explained: stays on Home and tours it (in place of the tour banner)
      case 'persona':
        setTourOffer('done');
        return window.setTimeout(() => setHomeTour('home'), 600);
      case 'rhythm':
        // Their day with God: set each practice's time on a clock, do one, then back here for the tour
        return navigate('/rhythm');
    }
  };

  // Their name if they gave one (onboarding or Settings); with none, Home just says hello
  const name = data.quiz.name?.trim() || '';
  const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const desktop = isDesktop;
  const tablet = !desktop && vp.w >= TABLET_MIN;
  const zoom = desktop ? Math.min(1, Math.max(vp.w / DESIGN_W, MIN_ZOOM)) : 1;
  const canvasW = desktop ? vp.w / zoom : vp.w;
  // The reading column narrows (down to about 600) when the canvas is narrower than Figma's
  const centerW = Math.min(750, canvasW - 116 - 2 * SIDE_W - 2 * COLUMN_GAP);
  // Desktop Home fits the screen: when the footer slides in, the canvas (and every column in it) gets that much shorter
  const canvasH = desktop ? Math.max(MIN_DESIGN_H, (vp.h - (footerShown ? 38 : 0)) / zoom) : 0;

  // Morning until noon, afternoon until 5pm, evening after (and overnight)
  const salutation = hour >= 5 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 17 ? 'Good afternoon' : 'Good evening';
  const greeting = (
    <h1 className={`lg:whitespace-nowrap ${TYPE.display}`} style={{ color: theme.greeting }}>
      {name ? `${salutation}, ${name}` : salutation}
    </h1>
  );
  const dateLine = (
    <p className={`text-right ${TYPE.bodyL} max-lg:text-[14px]`} style={{ color: theme.date }}>
      {date}
    </p>
  );
  const discovery = data.discovery;
  /** They picked a welcome passage (not "Not now"), so they've done their first discovery */
  const discoveryDone = !!discovery && !!firstPassage && firstPassage !== 'skipped';
  // ---- Home's arrangement: their own, or today's suggested order (their profile, adjusted by what they use) ----
  const baseKey = exp.home.order.join(',') + (exp.home.breatheFirst ? ':gentle' : '');
  const base = useMemo(() => baseCenter(exp.home.order, exp.home), [baseKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const suggested = useMemo(() => suggestedCenter(base), [base, layout]); // eslint-disable-line react-hooks/exhaustive-deps
  const arranged = resolveLayout(layout, suggested, base);
  const allIds = (): CardId[] => [...arranged.center, ...arranged.left, 'week'];
  /** Change the arrangement (it becomes their own) */
  const arrange = (next: Partial<Layout>) => saveLayout({ ...layout, preset: 'custom', ...next });
  const reorderCenter = (shown: CenterId[]) => arrange({ center: [...shown, ...arranged.center.filter(c => arranged.hidden.has(c))] });
  const hideCard = (id: CardId) => arrange({ hidden: [...layout.hidden.filter(h => h !== id), id], shown: (layout.shown ?? []).filter(s => s !== id) });
  const showCard = (id: CardId) => arrange({ hidden: layout.hidden.filter(h => h !== id), shown: [...(layout.shown ?? []).filter(s => s !== id), id] });
  const finishEditing = useCallback(() => {
    setEditing(false);
    // What they've seen, so a card added later is marked New
    saveLayout({ ...getLayout(), known: allIds() });
  }, [arranged]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Opening something on a card counts toward the suggested order */
  const tapped = (id: CardId) => (e: React.MouseEvent) => {
    if ((e.target as Element).closest?.('button, a, [role="button"]')) noteTap(id);
  };
  const editNote = !adaptOn()
    ? null
    : layout.center
      ? 'Your arrangement stays as you set it. Reset to go back to the suggested order.'
      : (() => {
          const up = climbers(base, suggested).map(id => CARD_INFO[id].name);
          return up.length ? `Suggested for you. Moved up because you use them: ${up.join(', ')}.` : 'Suggested for you. It adapts as you use Wholelicity.';
        })();
  const editButton = (align: 'right' | 'left') => (
    <EditHomeButton theme={theme} onEdit={() => setEditing(true)} hint={editHint && !editing && !tourActive && !checkInOpen && !rhythmTour && !readingTour && !talkTour} onHintDone={endEditHint} align={align} />
  );

  // The left column: today's check-in, then their rhythm (in their order)
  const leftCard = (id: LeftId) => (id === 'today' ? <HomeHeartToday theme={theme} onCheckIn={() => setCheckInOpen(true)} /> : <HomeRhythm theme={theme} firstReading={data.firstReading} />);
  const leftColumn = editing ? (
    <EditTiles<LeftId> theme={theme} label="left" ids={arranged.left} hidden={arranged.hidden} fresh={arranged.fresh} idle={new Set()} onReorder={ids => arrange({ left: ids })} onHide={hideCard} />
  ) : (
    <>
      {arranged.left
        .filter(id => !arranged.hidden.has(id))
        .map(id => (
          <div key={id} className="contents" onClickCapture={tapped(id)}>
            {leftCard(id)}
          </div>
        ))}
    </>
  );
  // Their learning path (or, on a discovery journey, that journey): in the centre column
  const pathCard = discovery ? (
    <DiscoveryJourney theme={theme} day={journeyDay(DEEP_DIVE_PLAN.days.length)} />
  ) : (
    <CurriculumGauge theme={theme} title={data.curriculum.title} context={data.pathContext} percent={data.percent} onClick={() => navigate('/learn')} resume={data.resumeLesson} onResume={() => navigate('/learn', { state: { continueLesson: true } })} />
  );

  // Once today's reading is done, the one thing offered is talking it over with Sophia
  const afterReading = data.today.done && data.day.place
    ? [
        { label: 'Talk it over with Sophia', onClick: () => window.dispatchEvent(new CustomEvent('home:ask-sophia', { detail: `I just read ${data.day.place}. Ask me what stood out to me, then help me see what it shows about God.` })) },
      ]
    : undefined;

  // Their sky has some light (shown to new readers once it does)
  const hasLight = getMoments().length > 0;

  const sophiaQuestions = beginner ? (data.discovery?.questions ?? data.starter.questions) : undefined;
  // Study steps follow the passage in focus: today's plan reading, or their first reading
  const startHerePlan = data.discovery ? { ...data.starter, steps: data.discovery.steps } : forPassage(data.starter, data.chapters?.[0] ?? data.starter.firstReading);
  /** A centre card, or null when it has nothing to show right now */
  const centerCard = (card: CenterId): React.ReactNode => {
    switch (card) {
      case 'study':
        return data.study ? <ContinueStudy theme={theme} title={data.study.title} detail={data.study.detail} onOpen={data.study.open} /> : null;
      case 'continue':
        return !beginner || data.has.history ? <ContinueReading theme={theme} info={data.continueInfo} onResume={data.resume} /> : null;
      case 'timewalk':
        return !beginner || data.has.history ? <HomeTimeWalk theme={theme} /> : null;
      case 'constellation':
        return !beginner || data.insightCount > 0 || hasLight ? <Constellation theme={theme} onExplore={state => navigate('/constellation', state ? { state } : undefined)} /> : null;
      case 'journal':
        // Today's page, with the day's prompt: for everyone from the first day
        return <HomeJournal theme={theme} readingPlace={data.day.place} />;
      case 'lead':
        return <HomeLead theme={theme} passage={data.chapters?.[0] ?? getReadingHistory()[0]} />;
      case 'community':
        return <HomeCommunity theme={theme} />;
      case 'breathe':
        return exp.home.breatheFirst ? null : <HomeBreathe theme={theme} gentle={false} />;
      case 'deeper':
        return !beginner ? <HomeDeeper theme={theme} passage={data.chapters?.[0] ?? getReadingHistory()[0]} /> : null;
      case 'word':
        return <HomeWord theme={theme} />;
      case 'wholeness':
        return <HomeWholeness theme={theme} />;
      case 'path':
        return pathCard;
      case 'intention':
        return <HomeIntention theme={theme} hideWhenEmpty={beginner && !intentionOpen} startEditing={intentionOpen} />;
      default:
        return null;
    }
  };
  // Cards with nothing to show right now (they appear on their own when there is)
  const idle = new Set<CardId>(arranged.center.filter(c => centerCard(c) === null));
  if (beginner && !data.has.week) idle.add('week');

  const readingCards = editing ? (
    <div className="flex w-full flex-col gap-4 pb-36">
      <LockedTile theme={theme} name="Today’s reading" note="Always at the top" />
      <EditTiles<CenterId> theme={theme} label="center" ids={arranged.center} hidden={arranged.hidden} fresh={arranged.fresh} idle={idle} onReorder={reorderCenter} onHide={hideCard} />
      <HiddenTray theme={theme} hidden={allIds().filter(id => arranged.hidden.has(id))} onShow={showCard} />
    </div>
  ) : (
    <>
      {discoveryDone ? (
        // They've been through their first discovery: Home moves them on
        <HomeNextSteps theme={theme} discovery={discovery!} curriculum={data.curriculum} showRevisit={pickedFirstPassageToday()} />
      ) : discovery ? (
        <DiscoveryHero theme={theme} discovery={discovery} name={name} />
      ) : (
        <TodaysReading
          theme={theme}
          reading={data.today}
          onStart={data.startReading}
          onStudy={data.studyToday}
          after={afterReading}
          stepIn={data.chapters?.[0]}
          echoBefore={exp.format === 'patterns'}
          echo={echo ? { from: echo.fromLabel, to: echo.to.label, onOpen: () => navigate('/bible', { state: { initialReference: echo.from, studyTool: 'threads' } }) } : undefined}
        />
      )}
      <div className="flex w-full flex-col" style={{ gap: theme.cardsGap }}>
        {/* Cards for where they are right now come first, on their own: a hard day's minute to breathe, their first steps */}
        {(exp.home.breatheFirst || dayShape?.gentle) && <HomeBreathe theme={theme} gentle />}
        {discovery && !discoveryDone && <DiscoveryThread theme={theme} discovery={discovery} />}
        {beginner && !discoveryDone && <HomeStartHere theme={theme} plan={startHerePlan} onGraduate={() => setGraduated(true)} firstWeek={firstWeekOffer} />}
        {/* After the first steps: a week of short readings (new to faith, exploring) */}
        {!beginner && firstWeekOn && <HomeFirstWeek theme={theme} onDone={() => setFirstWeekOn(false)} />}
        {/* "Start here" went before they began the first week: offered once more */}
        {!beginner && !firstWeekOn && weekOffer && <HomeFirstWeekOffer theme={theme} persona={persona} onBegin={() => setFirstWeekOn(true)} onDecline={() => setWeekOffer(false)} />}
        {/* Living whole: the weekly check-in on their day (after the first steps), or the one-time question */}
        {!beginner && !editing && <HomeWholenessInvite theme={theme} />}
        {discovery && wantsTeaching(data.quiz) && (
          <DiscoveryTeach
            theme={theme}
            discovery={discovery}
            reason={data.quiz.currentSeason === 'ministry_preparation' ? 'Shown because you’re preparing for ministry or leadership' : 'Shown because you lead a group'}
          />
        )}
        {/* The rest in their order: their own, or suggested (src/lib/home/layout.ts) */}
        {arranged.center
          .filter(id => !arranged.hidden.has(id) || (id === 'intention' && intentionOpen))
          .map(id => {
            const node = centerCard(id);
            return node ? (
              <div key={id} className="contents" onClickCapture={tapped(id)}>
                {node}
              </div>
            ) : null;
          })}
        {/* A few days in: keep Wholelicity in your Dock (once in a while, until installed) */}
        <HomeInstallNote theme={theme} />
      </div>
    </>
  );

  // This week, in the right column above Sophia's pane (for a new reader, once there's a week to show)
  const weekCard = editing ? (
    <div className="flex flex-col gap-2.5">
      {!arranged.hidden.has('week') && <EditTiles theme={theme} label="right" ids={['week'] as CardId[]} hidden={arranged.hidden} fresh={arranged.fresh} idle={idle} onReorder={() => {}} onHide={hideCard} />}
      <LockedTile theme={theme} name="Sophia" note="Always here, ready to talk" />
    </div>
  ) : arranged.hidden.has('week') || (beginner && !data.has.week) ? null : (
    <div className="contents" onClickCapture={tapped('week')}>
      <HomeWeek theme={theme} compact />
    </div>
  );
  // While editing, Sophia's pane rests behind her locked tile
  const sophiaRest = editing ? ' hidden' : '';

  return (
    <div ref={footerRoot} className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#2b2b2b] font-sans">
      {/* Landscape (crossfades when the time of day changes) */}
      <HomeBackdrop theme={theme} />

      {/* The page; scrolling down at its end slides the footer in, and this area shrinks to make room */}
      <div className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        {desktop ? (
          <div className="relative mx-auto transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ zoom, width: canvasW, height: canvasH, ['--home-nav-size' as string]: `${14 / zoom}px` }}>
            <div className="absolute left-6 right-[24.65px] top-4">
              <HomeHeader look={headerLook} onSearch={() => setSearchOpen(true)} />
            </div>

            <div className="absolute inset-x-[58px] top-[147px] mx-auto max-w-[1730px]">
              <div className="relative h-[83px]">
                <div className="absolute left-0 top-0 flex h-[69px] items-center">{greeting}</div>
                <div className="absolute right-0 top-0 flex h-[69px] items-center gap-4 whitespace-nowrap">
                  {dateLine}
                  {editButton('right')}
                </div>
              </div>
              <div className="h-px w-full" style={{ background: theme.divider }} />
            </div>

            <div className="absolute inset-x-[58px] bottom-0 top-[271px] mx-auto max-w-[1730px]">
              {/* Each card is raised above the bottom fade on its own (not the column), so the tour can lift one card at a time */}
              <div className="home-left absolute left-0 top-0 flex w-[400px] flex-col gap-8" style={{ bottom: SIDE_BOTTOM }}>{leftColumn}</div>

              <CenterColumn theme={theme} width={centerW}>
                {readingCards}
              </CenterColumn>

              {/* The right column: this week (once there is one), then Sophia's pane filling the rest, down to the bottom margin */}
              <div className="absolute right-0 top-0 z-[2] flex w-[400px] flex-col gap-8" style={{ bottom: SIDE_BOTTOM }}>
                {weekCard}
                <HomeSophia theme={theme} reflection={null} questions={sophiaQuestions} day={data.day} className={`min-h-0 flex-1${sophiaRest}`} />
              </div>
            </div>
          </div>
        ) : tablet ? (
          // Small laptops and landscape tablets: reading on the left, your path, rhythm and Sophia on the right
          <div className="flex flex-col gap-6 px-6 pb-16 pt-4">
            <HomeHeader look={headerLook} onSearch={() => setSearchOpen(true)} />
            <div className="flex flex-col gap-4 pt-4">
              <div className="flex items-center justify-between gap-6">
                {greeting}
                <div className="flex items-center gap-3">
                  {dateLine}
                  {editButton('right')}
                </div>
              </div>
              <div className="h-px w-full" style={{ background: theme.divider }} />
            </div>
            <div className="flex items-start gap-6">
              <div data-tour="scripture-card" className="flex min-w-0 flex-1 flex-col gap-8">{readingCards}</div>
              <div className="flex w-[340px] shrink-0 flex-col gap-6">
                {leftColumn}
                {weekCard}
                <HomeSophia theme={theme} reflection={null} questions={sophiaQuestions} day={data.day} className={`max-h-[680px]${sophiaRest}`} />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6 px-4 pb-10 pt-4 md:px-6">
            <HomeHeader look={headerLook} onSearch={() => setSearchOpen(true)} />
            <div className="flex flex-col gap-4 pt-4">
              <div className="flex items-end justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1 [&>p]:text-left">
                  {dateLine}
                  {greeting}
                </div>
                <div className="shrink-0 pb-1">{editButton('right')}</div>
              </div>
              <div className="h-px w-full" style={{ background: theme.divider }} />
            </div>
            <div data-tour="scripture-card" className="flex flex-col gap-6">{readingCards}</div>
            {weekCard}
            <HomeSophia theme={theme} reflection={null} questions={sophiaQuestions} day={data.day} className={`max-h-[680px]${sophiaRest}`} />
            <div className="flex flex-col gap-6">{leftColumn}</div>
          </div>
        )}
      </div>

      {/* The footer, in the colour the landscape fades to (it follows the time of day) */}
      <div
        className="relative shrink-0 overflow-hidden transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ height: footerShown ? 38 : 0 }}
        aria-hidden={!footerShown}
      >
        <SiteFooter tone="home" bg={sceneBottom(theme)} />
      </div>
      {/* Phones: room for the tab bar */}
      <div className="relative h-14 shrink-0 transition-colors duration-[2500ms] md:hidden" style={{ background: sceneBottom(theme) }} />

      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      {editing && (
        <EditBar
          preset={layout.preset}
          note={editNote}
          onPreset={p => saveLayout({ ...presetLayout(p, suggested, base, usageScores()), known: layout.known })}
          onReset={() => saveLayout({ hidden: [], preset: 'balanced', known: layout.known })}
          onDone={finishEditing}
        />
      )}

      {/* Sophia's welcome (every persona, in their own wording), ending with where they'd like to begin */}
      {tourActive && (
        <DashboardTour
          userName={data.quiz.name || ''}
          spiritualBackground={data.quiz.spiritualBackground || ''}
          chooser={<StartChooser theme={theme} answers={answers} onPick={beginAt} onEnter={() => beginAt('persona')} onNotNow={() => finishWelcome()} align="center" onViewChange={v => setChooserFull(v === 'persona')} />}
          chooserFull={chooserFull}
          onComplete={() => finishWelcome()}
          onSkip={() => finishWelcome()}
        />
      )}

      {/* The tour, offered on Home (not pushed): a banner under the header */}
      {tourOffer === 'pending' && !tourActive && !tourRunning && (
        <TourBanner
          top={desktop ? (16 + 80 + 14) * zoom : 92}
          onAccept={() => {
            setTourRunning(true);
            setTourOffer('done');
          }}
          onDismiss={() => setTourOffer('done')}
        />
      )}
      {homeTour && <PageTour steps={TOURS[homeTour]} onDone={() => setHomeTour(null)} />}
      {rhythmTour && rhythmTourParts && !tourActive && (
        <DashboardTour
          skipIntro
          userName={data.quiz.name || ''}
          spiritualBackground={data.quiz.spiritualBackground || ''}
          order={['rhythm-card', 'scripture-card', 'curriculum-card', 'sophia-panel']}
          messages={rhythmTourParts.messages}
          ending={rhythmTourParts.ending}
          onComplete={action => {
            setRhythmTour(null);
            if (action.startsWith('practice:')) {
              const id = action.slice('practice:'.length);
              if (id === 'scripture') return data.startReading();
              if (id === 'meditate') return navigate('/meditate', { state: { catalogId: breathForToday() } });
              return homeEvent('home:start-practice', id);
            }
            if (action === 'sophia') homeEvent('home:focus-sophia');
          }}
          onSkip={() => setRhythmTour(null)}
        />
      )}
      {checkInOpen && <DailyCheckIn onDone={() => setCheckInOpen(false)} />}
      {talkTour && !rhythmTour && !readingTour && !tourActive && (
        <DashboardTour
          skipIntro
          userName={data.quiz.name || ''}
          spiritualBackground={data.quiz.spiritualBackground || ''}
          order={talkTour.kept ? ['sophia-panel', 'constellation-card', 'scripture-card', 'rhythm-card'] : ['sophia-panel', 'scripture-card', 'rhythm-card']}
          messages={{
            'sophia-panel': 'I’m here on Home too, following your day. Our conversation is saved in Chat, so you can pick it up any time.',
            'constellation-card': 'Here’s the star you kept. Your Constellation is where what you learn about God gathers: everything you keep lights another star.',
          }}
          ending={{
            text: 'What would you like to do next?',
            choices: [
              { label: 'Keep talking with me', action: 'talk' },
              { label: 'Read today’s passage', action: 'read' },
              { label: 'Just look around', action: 'close' },
            ],
          }}
          onComplete={action => {
            const id = talkTour.conversationId;
            setTalkTour(null);
            if (action === 'talk') return navigate('/chat', id ? { state: { conversationId: id } } : undefined);
            if (action === 'read') return data.startReading();
          }}
          onSkip={() => setTalkTour(null)}
        />
      )}
      {readingTour && readingTourParts && !rhythmTour && !tourActive && (
        <DashboardTour
          skipIntro
          userName={data.quiz.name || ''}
          spiritualBackground={data.quiz.spiritualBackground || ''}
          order={['scripture-card', 'rhythm-card', 'curriculum-card', 'sophia-panel']}
          messages={readingTourParts.messages}
          ending={readingTourParts.ending}
          onComplete={action => {
            setReadingTour(null);
            if (action === 'reading') return navigate('/reading');
            if (action.startsWith('ask:')) return homeEvent('home:ask-sophia', action.slice('ask:'.length));
            if (action === 'sophia') homeEvent('home:focus-sophia');
          }}
          onSkip={() => setReadingTour(null)}
        />
      )}
      {tourRunning && (
        <DashboardTour
          skipIntro
          userName={data.quiz.name || ''}
          spiritualBackground={data.quiz.spiritualBackground || ''}
          onComplete={action => {
            setTourRunning(false);
            const routes: Record<string, string> = { sophia: '/chat', scripture: '/bible', curriculum: '/learn' };
            if (routes[action]) navigate(routes[action]);
          }}
          onSkip={() => setTourRunning(false)}
        />
      )}
    </div>
  );
}

/** Height of the bottom fade, from transparent to dark, behind "Scroll for more" */
const FADE_H = 160;
/** The colour at the very bottom of the scene: where its bottom fade ends */
const sceneBottom = (theme: HomeTheme) => theme.fade.match(/#[0-9a-f]{6}(?![\s\S]*#[0-9a-f]{6})/i)?.[0] ?? '#000000';

/** The scrolling reading space in the middle, with the bottom fade and "Scroll for more" cue */
function CenterColumn({ theme, width, children }: { theme: HomeTheme; width: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 8);
    setScrolled(el.scrollTop > 2);
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [update]);

  return (
    <>
      {/* Runs to the bottom of the screen so cards fade out instead of being cut off, and up to the
          divider above so scrolling cards slip under it (padded so, at rest, it lines up with the side columns) */}
      <div
        ref={ref}
        onScroll={update}
        className="home-scroll absolute bottom-0 overflow-y-auto overflow-x-hidden"
        style={{ top: -DIVIDER_GAP, width, left: `calc(50% - ${width / 2}px)`, ...(scrolled ? TOP_FADE : {}) }}
      >
        {/* The whole centre column is step 2 of the welcome tour */}
        <div data-tour="scripture-card" className="flex flex-col items-start gap-12" style={{ paddingTop: DIVIDER_GAP, paddingBottom: FADE_H }}>
          {children}
        </div>
      </div>
      {/* Full-width gradient; the side columns sit above it */}
      <div className="pointer-events-none absolute bottom-0 left-1/2 z-[1] w-[200vw] -translate-x-1/2" style={{ height: FADE_H, backgroundImage: theme.fade }} aria-hidden />
      {more && (
        <button
          type="button"
          onClick={() => ref.current?.scrollBy({ top: 420, behavior: 'smooth' })}
          className={`absolute bottom-[31px] left-1/2 z-[3] -translate-x-1/2 whitespace-nowrap rounded-full border px-3.5 py-[7px] ${TYPE.body}`}
          style={{ background: theme.cue.bg, borderColor: theme.cue.border, color: theme.cue.text }}
        >
          Scroll for more ↓
        </button>
      )}
    </>
  );
}
