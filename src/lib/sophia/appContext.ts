// ============ What Sophia knows of their time in the app ============
//
// A few short, factual lines about what's happening for them across Wholelicity (today's reading,
// what they've read, their lesson, a study in progress, their intention, today's rhythm), sent with
// every conversation so Sophia never has to ask what it could already know, once they've said yes
// (asked once, the first time they talk with it; changeable in Settings, "Let Sophia see what you're doing"). Their own writing is only included when they've
// also let it notice what they write.
//
// The same facts give Chat its starting points (chatStarters), so those always fit what they're doing.

import { focusIsThisWeek } from '@/lib/wholeness/plan';
import type { SuggestedTopic, UserPersona } from '@/types/chat';
import { dateKey } from '@/lib/activityLog';
import { getReadingHistory } from '@/lib/bibleApi';
import { formatDay, getActivePlan, getPlanDay, getTodayPlanDay, isPlanFinished } from '@/lib/readingPlan';
import { weekItems, type WeekItem } from '@/lib/wholeness/plan';
import { chaptersReadToday, getIntention, getPractice, getRhythm, isPracticeDone, INTENTION_FOCUSES, type Intention } from '@/lib/today/practices';
import { comfortForToday, questionsForToday } from '@/lib/home/comfort';
import { beginnerPlanFor, isBeginner } from '@/lib/home/beginner';
import { experienceFor, getExperience } from '@/lib/experience';
import { getQuizData } from '@/lib/onboardingState';
import { getCurriculumForUser } from '@/lib/curriculum/composeCurriculum';
import { findLessonPosition, getCurrentOrFirstLessonId, getCurriculumProgress } from '@/lib/curriculum/curriculumProgress';
import { getSessions, passageLabel } from '@/lib/studyMethods/sessions';
import { STUDY_METHODS } from '@/lib/studyMethods/methods';
import { getGeneralJournalEntry } from '@/lib/journalStorage';
import { plainText } from '@/components/journal/editor/refs';
import { readingConsent } from '@/lib/constellation/notice';
import { checkInNotes, shapeOf, todaysCheckIn } from '@/lib/checkin/checkin';
import { noticeNotes } from '@/lib/checkin/overTime';
import { AREAS, LIVE_WHOLE, stateName } from '@/lib/wholeness/areas';
import { checkThisWeek, currentFocus } from '@/lib/wholeness/weekly';
import { PRACTICES, isDoneThisWeek } from '@/lib/today/practices';
import { allDays, journeysUnderway, nextDay, nextOpensTomorrow, progressOf } from '@/lib/wholeness/journeys';
import { getPeople } from '@/lib/wholeness/people';
import { LEARNED_STAGE, getLearning } from '@/lib/wholeness/memory';
import { getWholenessProfile } from '@/lib/wholeness/weekly';

// ---- Their permission ----
//
// Asked once: the first time they talk with Sophia, a short card asks whether it may see what they're
// doing (AppAwareAsk). Until they answer, nothing from the app is sent. They can change it in Settings.

import { appAwareOn } from './awareness';
export { APP_AWARE_EVENT, appAwareAnswer, appAwareOn, setAppAware } from './awareness';

// ---- The facts ----

export interface TodaysReading {
  /** e.g. "Genesis 1–3" */
  passages: string;
  /** Why it's today's: their plan, a passage for a hard season, their first reading */
  kind: 'plan' | 'comfort' | 'questions' | 'first';
  /** Plan day number */
  day?: number;
  planName?: string;
  done: boolean;
}

const PLAN_NAMES: Record<string, string> = { canonical: 'Read through the Bible', chronological: 'the Bible in the order it happened', story: 'the Big Story plan' };

/** Today's reading, as Home shows it */
export function todaysReading(): TodaysReading | null {
  const quiz = getQuizData();
  const readNow = chaptersReadToday().length > 0;
  const plan = getActivePlan();
  const todayPlan = plan ? getTodayPlanDay(plan) : undefined;
  const planDay = plan && todayPlan && (!isPlanFinished(plan) || todayPlan.doneToday) ? getPlanDay(plan.planId, todayPlan.day) : undefined;
  if (plan && planDay) return { passages: formatDay(planDay), kind: 'plan', day: planDay.day, planName: PLAN_NAMES[plan.planId], done: !!todayPlan?.doneToday };
  const daily = experienceFor(quiz).dailyPassage;
  if (daily) {
    const p = daily === 'questions' ? questionsForToday() : comfortForToday();
    return { passages: p.label, kind: daily, done: readNow };
  }
  if (isBeginner()) {
    const f = beginnerPlanFor(quiz.spiritualBackground).firstReading;
    return { passages: `${f.book} ${f.chapter}`, kind: 'first', done: readNow };
  }
  return null;
}

/** The lesson they're on in Learn (once they've started) */
export function currentLesson(): { title: string; path: string; module: string } | null {
  const progress = getCurriculumProgress();
  if (!progress.currentLessonId && progress.completedLessons.length === 0) return null;
  const curriculum = getCurriculumForUser(getQuizData());
  const id = getCurrentOrFirstLessonId(curriculum);
  const pos = id ? findLessonPosition(curriculum, id) : null;
  if (!pos) return null;
  const mod = curriculum.phases[pos.phaseIndex].modules[pos.moduleIndex];
  const lesson = mod.sections[pos.sectionIndex].lessons[pos.lessonIndex];
  return { title: lesson.title, path: curriculum.title, module: mod.title };
}

/** A study they started and haven't finished (the most recent) */
export function studyInProgress(): { method: string; passage: string } | null {
  const s = getSessions()
    .filter(x => x.status === 'in-progress')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  if (!s) return null;
  return { method: STUDY_METHODS.find(m => m.id === s.methodId)?.name ?? 'Bible study', passage: passageLabel(s.passage) };
}

/** The chapters they've opened lately (newest first, no repeats) */
export function recentChapters(n = 3): string[] {
  const out: string[] = [];
  for (const h of getReadingHistory()) {
    const label = `${h.book} ${h.chapter}`;
    if (!out.includes(label)) out.push(label);
    if (out.length >= n) break;
  }
  return out;
}

export const intentionFocusLabel = (i: Intention) => INTENTION_FOCUSES.find(f => f.id === i.focus)?.label ?? i.focus;

// ---- For Sophia ----

const KIND_NOTE: Record<TodaysReading['kind'], string> = {
  plan: '',
  comfort: ' (a passage to rest in, because they told us this is a hard season)',
  questions: ' (Scripture that asks hard questions too, because they are in a season of questions)',
  first: ' (their first reading in the app)',
};

/** Short lines about what's happening for them in the app (empty unless they've said yes) */
export function appContextNotes(now = new Date()): string[] {
  if (!appAwareOn()) return [];
  const notes: string[] = [];
  const when = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  notes.push(`Today is ${when}.`);

  const r = todaysReading();
  if (r)
    notes.push(
      `Today's reading${r.kind === 'plan' ? ` (day ${r.day} of ${r.planName ?? 'their reading plan'})` : ''}: ${r.passages}${KIND_NOTE[r.kind]}. ${r.done ? 'They have read it today.' : 'They have not read it yet today.'}`,
    );
  else notes.push('They have no reading plan right now.');

  const read = chaptersReadToday().map(c => c.label);
  if (read.length) notes.push(`Chapters they read today: ${read.join(', ')}.`);
  const recent = recentChapters().filter(c => !read.includes(c));
  if (recent.length) notes.push(`Chapters they opened recently: ${recent.join(', ')}.`);

  const lesson = currentLesson();
  if (lesson) notes.push(`In Learn they're on the lesson "${lesson.title}" (${lesson.module}, in ${lesson.path}).`);

  const study = studyInProgress();
  if (study) notes.push(`They have a ${study.method} study of ${study.passage} in progress.`);

  const intention = getIntention();
  if (intention)
    notes.push(
      `Their intention for this season, in their words: "${intention.text}" (${intentionFocusLabel(intention)}). Let it shape what you emphasize where it truly fits; don't force it into every answer.`,
    );

  const key = dateKey(now);
  const rhythm = getRhythm()
    .map(getPractice)
    .filter((p): p is NonNullable<typeof p> => !!p);
  if (rhythm.length) {
    const done = rhythm.filter(p => isPracticeDone(p, key)).map(p => p.name);
    const left = rhythm.filter(p => !done.includes(p.name)).map(p => p.name);
    notes.push(`Their daily practices (the app calls them "Your practices"): ${done.length ? `done today: ${done.join(', ')}` : 'nothing done yet today'}${left.length ? `; still to do: ${left.join(', ')}` : ''}. Never treat this as a score.`);
  }
  const weekList = weekItems();
  if (weekList.length) {
    const name = (i: WeekItem) => (i.kind === 'journey' ? `${i.journey.name} (${i.status})` : i.practice.name);
    const done = weekList.filter(i => i.done).map(name);
    const left = weekList.filter(i => !i.done).map(name);
    notes.push(`Their practices this week: ${[done.length ? `done: ${done.join(', ')}` : null, left.length ? `not yet: ${left.join(', ')}` : null].filter(Boolean).join('; ')}.`);
  }

  // Living whole: this week's focus, their weekly check-in (as words), and the practices they've done this week
  const focus = currentFocus();
  if (focus)
    notes.push(
      `${focusIsThisWeek() ? 'This week they asked' : 'When they began, they asked'} for God's help most with: ${AREAS[focus].name === 'Your walk with God' ? 'their walk with God' : AREAS[focus].name.toLowerCase()}. Where it fits, let your encouragement and suggestions lean that way, always starting from who God is.`,
    );
  const week = checkThisWeek(now);
  if (week) {
    const parts = [week.god && `walk with God: ${stateName(week.god).toLowerCase()}`, ...LIVE_WHOLE.map(a => week.areas[a] && `${AREAS[a].name.toLowerCase()}: ${stateName(week.areas[a]!).toLowerCase()}`)].filter(Boolean);
    if (parts.length) notes.push(`In this week's check-in before God they said: ${parts.join('; ')}. Never treat this as a score.`);
  }
  const practiced = PRACTICES.filter(p => p.area !== 'god' && isDoneThisWeek(p)).map(p => p.name);
  if (practiced.length) notes.push(`Practices they've done this week: ${practiced.join(', ')}.`);
  for (const j of journeysUnderway()) {
    const next = nextDay(j);
    if (next)
      notes.push(
        `They're on a journey in Practices: "${j.name}", day ${next.number} of ${allDays(j).length} next ("${next.day.title}")${nextOpensTomorrow(j, progressOf(j.id)) ? ', which opens tomorrow (one new day each day; they finished today’s)' : ''}.`,
      );
  }
  const people = getPeople().length;
  if (people) notes.push(`They keep a private list of ${people} ${people === 1 ? 'person' : 'people'} they pray for (in Journal, People). You don't know who; don't ask for names unless they bring someone up.`);
  const verses = getLearning();
  if (verses.length) notes.push(`They're memorizing Scripture: ${verses.map(v => v.reference).slice(0, 6).join(', ')}${verses.filter(v => v.stage >= LEARNED_STAGE).length ? ' (some already hidden in their heart)' : ''}.`);
  const { church, smallGroup } = getWholenessProfile();
  if (church || smallGroup) notes.push(`Their church: ${[church, smallGroup && `small group: ${smallGroup}`].filter(Boolean).join(', ')}. Encourage them toward their church community; never replace it.`);
  const library = PRACTICES.filter(p => p.kind === 'guided' && p.area !== 'god').map(p => `${p.name} (${AREAS[p.area].name.toLowerCase()})`);
  notes.push(`Practices they can find under More, then Practices, if one would help: ${library.join(', ')}. Suggest one only when it truly fits.`);

  // Their own words, only when they've let Sophia notice what they write
  if (readingConsent() === 'on') {
    // As words: a prayer or verse block's markup isn't sent
    const page = plainText(getGeneralJournalEntry(`home-${key}`)?.text ?? '').replace(/\s+/g, ' ').trim();
    if (page) notes.push(`They wrote on today's journal page: "${page.slice(0, 300)}${page.length > 300 ? '…' : ''}"`);
  }
  return notes;
}

/**
 * How Sophia should speak with them (the chat's "tone" lines). Their onboarding answers always shape it;
 * today's check-in (their heart and God words, and their note) and patterns across check-ins are
 * personal, so they're only sent once they've let Sophia see what they're doing.
 */
export function toneNotes(): string[] {
  const base = getExperience().sophiaNotes;
  return appAwareOn() ? [...base, ...checkInNotes(), ...noticeNotes()] : base;
}

// ---- Chat's starting points ----

const DEFAULTS: SuggestedTopic[] = [
  { id: 'grace', title: 'Understanding grace', prompt: 'I want to understand grace better. Can you help me explore it?', category: 'exploration' },
  { id: 'peace', title: 'Finding peace', prompt: 'Can we explore what Scripture says about finding peace in God?', category: 'growth' },
  { id: 'pray', title: 'Learning to pray', prompt: 'Help me grow in prayer. Where do I start?', category: 'growth' },
  { id: 'god', title: 'Who God is', prompt: 'Show me a passage that reveals who God is, and walk me through it.', category: 'exploration' },
];

const BY_BACKGROUND: Record<string, SuggestedTopic[]> = {
  new_to_faith: [
    { id: 'start', title: 'Where to start', prompt: "I'm new to the Bible. Where should I start reading?", category: 'exploration' },
    { id: 'basics', title: 'Basic questions', prompt: 'I have some basic questions about following Jesus. Can we talk them through?', category: 'exploration' },
  ],
  exploring_faith: [
    { id: 'jesus', title: 'Who is Jesus?', prompt: 'Who is Jesus, really? Help me look at what the Bible says.', category: 'exploration' },
    { id: 'questions', title: 'An honest question', prompt: 'I have an honest question about faith. Can we explore it together?', category: 'exploration' },
  ],
  pastor_leader: [
    { id: 'sermon', title: 'Sermon study', prompt: 'Help me do an exegetical study of a passage for my next message.', category: 'study' },
    { id: 'care', title: 'Wisdom for pastoral care', prompt: 'I need scriptural wisdom for a pastoral care situation.', category: 'growth' },
  ],
  seminary_student: [
    { id: 'exegesis', title: 'Work through a passage', prompt: 'Help me work through a passage closely: the original words, the context, and the theology.', category: 'study' },
  ],
};

const HEAVY = new Set(['rain', 'storm']);

/** Starting points from what they're doing in the app (none if they've turned that off) */
export function appStarters(): SuggestedTopic[] {
  const out: SuggestedTopic[] = [];
  if (appAwareOn()) {
    const r = todaysReading();
    if (r)
      out.push({
        id: 'reading',
        title: `Today’s reading: ${r.passages}`,
        prompt: r.done
          ? `I just read ${r.passages}. Help me see what it shows about God, and what it means for me today.`
          : `Help me reflect on today's reading, ${r.passages}. I'd like to understand it more deeply.`,
        category: 'daily',
      });
    else {
      const last = chaptersReadToday().at(-1)?.label ?? recentChapters(1)[0];
      if (last) out.push({ id: 'reading', title: `What you read: ${last}`, prompt: `I've been reading ${last}. Help me see what it shows about God.`, category: 'daily' });
    }

    const shape = shapeOf(todaysCheckIn());
    if (shape)
      out.push(
        HEAVY.has(shape.heart.area)
          ? { id: 'heart', title: `Feeling ${shape.heart.word.toLowerCase()} today`, prompt: `I checked in feeling ${shape.heart.word.toLowerCase()} today. What does God say to me in this?`, category: 'growth' }
          : { id: 'heart', title: `Feeling ${shape.heart.word.toLowerCase()} today`, prompt: `I'm feeling ${shape.heart.word.toLowerCase()} today. Help me bring that to God.`, category: 'growth' },
      );

    const intention = getIntention();
    if (intention)
      out.push({ id: 'intention', title: `Your intention: ${intentionFocusLabel(intention)}`, prompt: `My intention this season is "${intention.text}". Help me take one step toward it today.`, category: 'growth' });

    const focus = currentFocus();
    if (focus && focus !== 'god')
      out.push({ id: 'focus', title: `${focusIsThisWeek() ? 'This week' : 'Your focus'}: ${AREAS[focus].name}`, prompt: `${focusIsThisWeek() ? 'This week I asked' : 'I asked'} for God's help with my ${AREAS[focus].name.toLowerCase()}. Can we talk about it, starting with who God is?`, category: 'growth' });

    const lesson = currentLesson();
    if (lesson) out.push({ id: 'lesson', title: `Your lesson: ${lesson.title}`, prompt: `I'm working through "${lesson.title}" in ${lesson.path}. Help me go deeper with it.`, category: 'study' });

    const study = studyInProgress();
    if (study) out.push({ id: 'study', title: `Your ${study.method} study`, prompt: `I'm partway through a ${study.method} study of ${study.passage}. Can you help me with the next step?`, category: 'study' });
  }
  return out;
}

/** Chat's starting points: what they're doing in the app first, then ones that suit who they are */
export function chatStarters(persona?: UserPersona | null, max = 4): SuggestedTopic[] {
  const out = appStarters();
  const bg = persona?.spiritualBackground ?? getQuizData().spiritualBackground ?? '';
  for (const t of [...(BY_BACKGROUND[bg] ?? []), ...DEFAULTS]) if (!out.some(o => o.id === t.id)) out.push(t);
  return out.slice(0, max);
}
