import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useTimePeriod } from '@/lib/timeAwareness';
import { useAuth } from '@/contexts/AuthContext';
import { SearchOverlay } from '@/components/search/SearchOverlay';
import { DashboardTour } from '@/components/onboarding-tour/DashboardTour';
import { getQuizData, markFullyOnboarded, shouldShowWelcomeDashboard } from '@/lib/onboardingState';
import { getCurriculumForUser } from '@/lib/curriculum/composeCurriculum';
import { getProgressPercentage } from '@/lib/curriculum/curriculumProgress';
import { formatDay, getActivePlan, getCurrentDay, getPlanDay, isPlanFinished, type PlanDayState } from '@/lib/readingPlan';
import { checkIn, getRhythm, isPracticeDone, orderForTime } from '@/lib/today/practices';
import { BIBLE_BOOKS, getReadingHistory, type BibleReference } from '@/lib/bibleApi';
import { getInsightCount, getTopThemes } from '@/lib/insights';
import { GOD_ATTRIBUTES, countByAttribute, getPortraitEntries } from '@/lib/portraits';
import { getBookFocus, getDayVerse, parseFocusRef } from '@/lib/home/bookFocus';
import { HomeHeader } from './HomeHeader';
import { HomeSophia, type SophiaReflection } from './HomeSophia';
import { Constellation, ContinueReading, CurriculumGauge, DailyRhythms, LearningPathSelector, PortraitsOfGod, TodaysReading, type ContinueInfo, type RhythmItem, type TodayReading } from './HomeCards';
import { MORNING, NIGHT, SERIF, type HomeTheme } from './homeTheme';

/** Figma frame size */
const DESIGN_W = 1846;
/** Below this the page scrolls; above it the side columns fit the viewport */
const MIN_DESIGN_H = 780;
const DESKTOP_MIN = 1024;
/** Side columns run to the bottom of the viewport, leaving this much room */
const SIDE_BOTTOM = 32;

const short = (book: string) => (book === 'Psalms' ? 'Psalm' : book);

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

function useHomeData(night: boolean) {
  const navigate = useNavigate();
  const { period } = useTimePeriod();
  const quiz = getQuizData();
  const curriculum = useMemo(() => getCurriculumForUser(quiz), [quiz]);
  const percent = getProgressPercentage(curriculum);
  const [tick, setTick] = useState(0);

  // Daily rhythms: the three practices that fit this time of day best
  const rhythms: RhythmItem[] = useMemo(
    () =>
      orderForTime(getRhythm(), period)
        .slice(0, 3)
        .map(p => ({ id: p.id, title: p.name, detail: p.description, done: isPracticeDone(p) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [period, tick]
  );
  const toggleRhythm = (id: string) => {
    const practice = orderForTime(getRhythm(), period).find(p => p.id === id);
    if (!practice) return;
    if (practice.kind === 'check' && !isPracticeDone(practice)) {
      checkIn(practice);
      setTick(t => t + 1);
    } else {
      navigate('/today');
    }
  };

  // Today's reading
  const plan = getActivePlan();
  const planDay = plan && !isPlanFinished(plan) ? getPlanDay(plan.planId, getCurrentDay(plan)) : undefined;
  const firstChapter = planDay?.chapters[0];
  const todayFocus = getBookFocus(firstChapter?.book ?? 'John');
  const verse = getDayVerse(night);
  const today: TodayReading = planDay
    ? { day: planDay.day, title: todayFocus?.title ?? 'Today’s reading', passages: formatDay(planDay).replace(/ · /g, '  ·  '), minutes: planDay.chapters.length * 4, verse }
    : plan
      ? { title: 'You’ve read the whole Bible', passages: 'Start again, or choose a new plan', verse }
      : { title: 'The God who speaks', passages: 'Read through the Bible, a little each day', verse };
  const startReading = () => {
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
          title: sameAsToday ? `${short(last.book)} ${last.chapter}` : (lastFocus?.title ?? `${short(last.book)} ${last.chapter}`),
          subtitle: 'Pick up where you left off',
          progress: last.chapter / lastBook.chapters,
          progressCaption: `Chapter ${last.chapter} of ${lastBook.chapters}`,
          next,
        }
      : { reference: 'John 1', title: 'The Word who became flesh', subtitle: 'A good place to begin: meet Jesus in John', progress: 0, progressCaption: 'Chapter 1 of 21', next: 'John 2' };
  const resume = () => navigate('/bible', { state: { initialReference: last ? { book: last.book, chapter: last.chapter } : { book: 'John', chapter: 1 } } });

  // Sophia's reflection follows today's reading
  const reflectionBook = firstChapter?.book ?? last?.book ?? 'John';
  const reflectionFocus = getBookFocus(reflectionBook);
  const parsed = reflectionFocus ? parseFocusRef(reflectionFocus.ref) : null;
  const reflection: SophiaReflection | null = reflectionFocus
    ? {
        place: firstChapter ? `${short(firstChapter.book)} ${firstChapter.chapter}` : short(reflectionBook),
        text: reflectionFocus.reflection,
        ref: reflectionFocus.ref,
        goTo: parsed ? ({ book: parsed.book, chapter: parsed.chapter, verse: parsed.verse, endVerse: parsed.endVerse } as BibleReference) : null,
        title: reflectionFocus.title,
      }
    : null;

  // Constellation
  const insightCount = getInsightCount();
  const topTheme = getTopThemes(1)[0]?.theme ?? 'Faithfulness';

  // Portraits of God: the attribute you've noticed most, or one to watch for today
  const entries = getPortraitEntries();
  const counts = countByAttribute(entries);
  const topId = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const top = GOD_ATTRIBUTES.find(a => a.id === topId);
  const dayIndex = Math.floor(Date.now() / 86_400_000) % GOD_ATTRIBUTES.length;
  const portrait = top
    ? { title: top.name, description: `You’re discovering that He is ${top.name.toLowerCase()}. ${top.summary}` }
    : { title: GOD_ATTRIBUTES[dayIndex].name, description: `${GOD_ATTRIBUTES[dayIndex].summary} Watch for it in today’s reading.` };

  return { quiz, curriculum, percent, rhythms, toggleRhythm, today, startReading, continueInfo, resume, reflection, insightCount, topTheme, portrait };
}

// ============ Page ============

export function HomeDashboard() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { period } = useTimePeriod();
  const { user } = useAuth();
  const vp = useViewport();

  // Morning from dawn to late afternoon, night for evening and night (?home=night to preview)
  const forced = params.get('home');
  const night = forced ? forced === 'night' : period === 'evening' || period === 'night';
  const theme: HomeTheme = night ? NIGHT : MORNING;
  const data = useHomeData(night);

  const [searchOpen, setSearchOpen] = useState(false);
  const [tourActive, setTourActive] = useState(() => shouldShowWelcomeDashboard());

  const name = data.quiz.name?.trim();
  const meta = (user?.user_metadata ?? {}) as { avatar_url?: string; picture?: string };
  const avatarUrl = meta.avatar_url || meta.picture;
  const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase();

  const desktop = vp.w >= DESKTOP_MIN;
  const zoom = desktop ? Math.min(1, vp.w / DESIGN_W) : 1;
  const canvasW = desktop ? Math.max(DESIGN_W, vp.w / zoom) : vp.w;
  const canvasH = desktop ? Math.max(MIN_DESIGN_H, vp.h / zoom) : 0;

  const avatar = (
    <div className="size-[52px] shrink-0 overflow-hidden rounded-full border" style={{ borderColor: theme.avatarBorder }}>
      {avatarUrl ? (
        <img src={avatarUrl} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        <div className={`${SERIF} flex size-full items-center justify-center bg-white/[0.12] text-[22px]`} style={{ color: theme.greeting }}>
          {(name?.[0] ?? 'W').toUpperCase()}
        </div>
      )}
    </div>
  );
  const greeting = (
    <h1 className={`${SERIF} whitespace-nowrap text-[44px] leading-[1.12] tracking-[-0.6px] max-lg:text-[32px]`} style={{ color: theme.greeting }}>
      {name ? `Hi, ${name}!` : 'Hi there!'}
    </h1>
  );
  const dateLine = (
    <p className="whitespace-nowrap text-[10px] font-semibold leading-[1.45]" style={{ color: theme.date }}>
      {date}
    </p>
  );
  const search = (
    <button
      type="button"
      onClick={() => setSearchOpen(true)}
      className="flex h-[57px] w-full items-center gap-3.5 rounded-[29px] border px-[19px] text-left text-white"
      style={{ background: theme.search.bg, borderColor: theme.search.border, backdropFilter: theme.search.blur }}
    >
      <Search className="size-6 shrink-0" strokeWidth={1.75} />
      <span className="min-w-0 flex-1 truncate text-[17px] leading-normal">Search Scripture, insights, and more</span>
    </button>
  );

  const leftColumn = (
    <>
      <LearningPathSelector theme={theme} title={data.curriculum.title} onClick={() => navigate('/learn')} />
      <CurriculumGauge theme={theme} percent={data.percent} onClick={() => navigate('/learn')} />
      <DailyRhythms theme={theme} items={data.rhythms} onToggle={data.toggleRhythm} />
    </>
  );

  const readingCards = (
    <>
      <TodaysReading theme={theme} reading={data.today} onStart={data.startReading} onStudy={() => navigate('/study')} />
      <div className="flex w-full flex-col" style={{ gap: theme.cardsGap }}>
        <ContinueReading theme={theme} info={data.continueInfo} onResume={data.resume} />
        <Constellation theme={theme} count={data.insightCount} label={data.topTheme} onExplore={() => navigate('/insights')} />
      </div>
      <PortraitsOfGod theme={theme} title={data.portrait.title} description={data.portrait.description} onClick={() => navigate('/journal')} />
    </>
  );

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#2b2b2b] font-sans">
      {/* Landscape */}
      <div className="absolute inset-0 bg-no-repeat" style={theme.background} aria-hidden />
      {theme.overlay && <div className="absolute inset-0" style={{ backgroundImage: theme.overlay }} aria-hidden />}

      <div className="relative h-full overflow-y-auto overflow-x-hidden">
        {desktop ? (
          <div className="relative mx-auto" style={{ zoom, width: canvasW, height: canvasH, ['--home-nav-size' as string]: `${14 / zoom}px` }}>
            <div className="absolute left-6 right-[24.65px] top-4">
              <HomeHeader theme={theme} />
            </div>

            <div className="absolute inset-x-[58px] top-[147px] mx-auto max-w-[1730px]">
              <div className="relative h-[83px]">
                <div className="absolute left-0 top-0 flex h-[69px] items-center gap-4">
                  {avatar}
                  {greeting}
                </div>
                <div className="absolute left-1/2 top-[27px] -translate-x-1/2">{dateLine}</div>
                <div className="absolute right-0 top-1.5 w-[414px]">{search}</div>
              </div>
              <div className="h-px w-full" style={{ background: theme.divider }} />
            </div>

            <div className="absolute inset-x-[58px] bottom-0 top-[271px] mx-auto max-w-[1730px]">
              <div className="absolute left-0 top-0 flex w-[400px] flex-col gap-8" style={{ bottom: SIDE_BOTTOM }}>{leftColumn}</div>

              <CenterColumn theme={theme} bottomGap={82}>
                {readingCards}
              </CenterColumn>

              <HomeSophia theme={theme} reflection={data.reflection} className="absolute right-0 top-0 w-[400px]" style={{ bottom: SIDE_BOTTOM }} />
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6 px-4 pb-28 pt-4">
            <HomeHeader theme={theme} />
            <div className="flex flex-col gap-4 pt-4">
              <div className="flex items-center gap-4">
                {avatar}
                <div className="min-w-0">
                  {dateLine}
                  {greeting}
                </div>
              </div>
              {search}
              <div className="h-px w-full" style={{ background: theme.divider }} />
            </div>
            {readingCards}
            <HomeSophia theme={theme} reflection={data.reflection} className="h-[680px]" />
            <div className="flex flex-col gap-6">{leftColumn}</div>
          </div>
        )}
      </div>

      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      {tourActive && (
        <DashboardTour
          userName={data.quiz.name || ''}
          spiritualBackground={data.quiz.spiritualBackground || ''}
          onComplete={action => {
            markFullyOnboarded();
            setTourActive(false);
            const routes: Record<string, string> = { sophia: '/chat', scripture: '/bible', curriculum: '/learn' };
            if (routes[action]) navigate(routes[action]);
          }}
          onSkip={() => {
            markFullyOnboarded();
            setTourActive(false);
          }}
        />
      )}
    </div>
  );
}

/** The scrolling reading space in the middle, with the bottom fade and "Scroll for more" cue */
function CenterColumn({ theme, bottomGap, children }: { theme: HomeTheme; bottomGap: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);

  const update = useCallback(() => {
    const el = ref.current;
    if (el) setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 8);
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
      <div ref={ref} onScroll={update} className="home-scroll absolute left-1/2 top-0 w-[750px] -translate-x-1/2 overflow-y-auto overflow-x-hidden" style={{ bottom: bottomGap }}>
        <div className="flex flex-col items-start gap-12 pb-6">{children}</div>
      </div>
      <div className="pointer-events-none absolute left-1/2 h-[66px] w-[776px] -translate-x-1/2" style={{ bottom: bottomGap, backgroundImage: theme.fade }} aria-hidden />
      {more && (
        <button
          type="button"
          onClick={() => ref.current?.scrollBy({ top: 420, behavior: 'smooth' })}
          className="absolute bottom-[31px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-3.5 py-[7px] text-[15px] leading-[1.45]"
          style={{ background: theme.cue.bg, borderColor: theme.cue.border, color: theme.cue.text }}
        >
          Scroll for more ↓
        </button>
      )}
    </>
  );
}
