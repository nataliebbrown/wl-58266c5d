// ============ Guided study, inside the Bible's study pane ============
//
// The same study methods as the Study page (SOAP, Inductive, Lectio Divina…),
// worked through beside the real reader instead of on a page of their own:
// pick a method, then each step in the pane; verses are tapped in the reader,
// hints come from Sophia (the pane's other mode), and the finished study goes
// to the journal. Progress is saved as they go, so leaving and coming back
// (or switching to Sophia) picks up where they were.

import { toast } from 'sonner';
import { groupGuide } from '@/lib/study/studyStart';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, ChevronRight, Clock, NotebookPen, RotateCcw, Trash2, User, X } from 'lucide-react';
import { TooltipPortal } from '@radix-ui/react-tooltip';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { useDarkMode } from '@/components/layout/DarkModeContext';
import { fetchPassage, type BiblePassage, type BibleReference } from '@/lib/bibleApi';
import { STUDY_METHODS, fillTemplate, getMethod, type StudyStep } from '@/lib/studyMethods/methods';
import { getExperience } from '@/lib/experience';

/** The methods, with the ones that suit how they learn first (src/lib/experience.ts) */
function suggestedMethods() {
  const first = getExperience().bible.methodsFirst;
  const rank = (id: string) => (first.includes(id) ? first.indexOf(id) : first.length + STUDY_METHODS.findIndex(m => m.id === id));
  return [...STUDY_METHODS].sort((a, b) => rank(a.id) - rank(b.id));
}
import { BIBLE_CHARACTERS } from '@/lib/studyMethods/characters';
import {
  createSession,
  deleteSession,
  getSession,
  getSessions,
  passageLabel,
  saveSession,
  type StudySession,
} from '@/lib/studyMethods/sessions';
import { finishSession, studyContext, studyHintPrompt } from '@/lib/studyMethods/actions';
import { getVerseWords, matchWordsByGloss, type OriginalWord } from '@/lib/originalLanguage';
import { getAttribute } from '@/lib/portraits';
import { StudyStepCard } from './StudyStepCard';

/** The study open in the Bible pane (so it survives switching to Sophia, or leaving the page) */
const ACTIVE_KEY = 'wl-bible-guided-session';

/** Sophia's background for the study open in the Bible pane, if any (before the pane has mounted) */
export function activeGuidedStudyContext(): string | undefined {
  const s = readActive();
  return s ? studyContext(s) : undefined;
}

export type StudyVerseRef = { book: string; chapter: number; verse: number };

/** The verse a study has chosen (its SOAP verse, or the verse of its word), marked in the reader while it's open */
function chosenVerse(s: StudySession | null): StudyVerseRef | null {
  if (!s || s.status !== 'in-progress') return null;
  const verse = s.verse?.number ?? s.original?.verse;
  return verse ? { book: s.passage.book, chapter: s.passage.chapter, verse } : null;
}

/** The chosen verse of the study open in the Bible pane (before the pane has mounted) */
export function activeGuidedStudyVerse(): StudyVerseRef | null {
  return chosenVerse(readActive());
}

function readActive(): StudySession | null {
  try {
    const id = localStorage.getItem(ACTIVE_KEY);
    return id ? getSession(id) ?? null : null;
  } catch {
    return null;
  }
}

function writeActive(id: string | null) {
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id);
    else localStorage.removeItem(ACTIVE_KEY);
  } catch {
    /* fine: it just won't reopen by itself */
  }
}

/** "Don't ask me again" on starting a study over */
const SKIP_START_OVER_KEY = 'wl-study-start-over-no-ask';
function skipStartOverCheck(): boolean {
  try {
    return localStorage.getItem(SKIP_START_OVER_KEY) === '1';
  } catch {
    return false;
  }
}
function setSkipStartOverCheck() {
  try {
    localStorage.setItem(SKIP_START_OVER_KEY, '1');
  } catch {
    /* then it just asks next time */
  }
}

const one = (book: string) => (book === 'Psalms' ? 'Psalm' : book);

/** Opening the guided study from elsewhere (a link, the dictionary's "Study this word"…) */
export interface GuidedLaunch {
  /** Start this method on the chapter in view */
  methodId?: string;
  /** Word study of a word already chosen (skips "Choose a word") */
  word?: { strong: string; original: string; translit: string; gloss: string; verse: number };
  /** Reopen this study */
  sessionId?: string;
  /** Show every study */
  view?: 'all';
}

interface GuidedStudyPaneProps {
  /** The chapter in view (where a new study starts) */
  book: string;
  chapter: number;
  /** The verse last tapped in the reader */
  focusVerse: { chapter: number; verse: number } | null;
  /** Hand a question to Sophia (switches the pane to it) */
  onAskSophia: (prompt: string) => void;
  /** What Sophia should know about the study (undefined when none is open) */
  onContext: (context: string | undefined) => void;
  /** Take the reader to the study's passage */
  onGoTo: (ref: BibleReference) => void;
  /** Back to the study tools */
  onDone: () => void;
  /** The study's chosen verse, to keep marked in the reader (null when there's none) */
  onStudyVerse: (ref: StudyVerseRef | null) => void;
  /** Close the reader's verse menu (the verse was used; moving on) */
  onClearSelection: () => void;
  /** Something to open as soon as the pane shows (then onLaunched) */
  launch?: GuidedLaunch | null;
  onLaunched?: () => void;
}

export function GuidedStudyPane({ book, chapter, focusVerse, onAskSophia, onContext, onGoTo, onDone, onStudyVerse, onClearSelection, launch, onLaunched }: GuidedStudyPaneProps) {
  const navigate = useNavigate();
  const [session, setSession] = useState<StudySession | null>(() => readActive());
  /** With no study open: the methods, the people to follow (character study), or every study */
  const [view, setView] = useState<'methods' | 'person' | 'all'>('methods');

  // ---- Session ----
  const open = (s: StudySession | null) => {
    setSession(s);
    writeActive(s?.id ?? null);
  };
  const update = useCallback((patch: Partial<StudySession>) => {
    setSession(prev => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      saveSession(next);
      return next;
    });
  }, []);
  const start = (methodId: string, extra: Partial<StudySession> = {}, passage = { book, chapter }) => {
    const s = { ...createSession(methodId, passage), ...extra };
    saveSession(s);
    setView('methods');
    open(s);
  };
  /** Open a study, taking the reader to its passage if it's elsewhere */
  const openStudy = (s: StudySession) => {
    if (s.passage.book !== book || s.passage.chapter !== chapter) onGoTo({ book: s.passage.book, chapter: s.passage.chapter });
    setView('methods');
    open(s);
  };

  // Opened from elsewhere: a study to reopen, a method to start, or every study
  useEffect(() => {
    if (!launch) return;
    const target = launch.sessionId ? getSession(launch.sessionId) : undefined;
    if (target) openStudy(target);
    else if (launch.view === 'all') {
      open(null);
      setView('all');
    } else if (launch.methodId === 'character') {
      open(null);
      setView('person');
    } else if (launch.methodId && getMethod(launch.methodId)) {
      const w = launch.word;
      start(
        launch.methodId,
        w ? { word: w.gloss, original: { strong: w.strong, word: w.original, translit: w.translit, gloss: w.gloss, verse: w.verse }, stepIndex: 1 } : {}
      );
    } else {
      open(null);
      setView('methods');
    }
    onLaunched?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launch]);

  // Sophia follows the study (and keeps it when the pane switches to it, which unmounts this view)
  useEffect(() => {
    onContext(session ? studyContext(session) : undefined);
  }, [session, onContext]);
  // The chosen verse stays marked in the reader
  const marked = chosenVerse(session);
  const markedKey = marked ? `${marked.book}:${marked.chapter}:${marked.verse}` : '';
  useEffect(() => {
    onStudyVerse(marked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markedKey, onStudyVerse]);

  // ---- The study's passage text (verse text, read-aloud) ----
  const [passage, setPassage] = useState<BiblePassage | null>(null);
  const passageRef = session?.passage;
  useEffect(() => {
    if (!passageRef) return;
    let cancelled = false;
    fetchPassage({ book: passageRef.book, chapter: passageRef.chapter }, { translation: 'BSB' })
      .then(p => !cancelled && setPassage(p))
      .catch(() => !cancelled && setPassage(null));
    return () => {
      cancelled = true;
    };
  }, [passageRef?.book, passageRef?.chapter]); // eslint-disable-line react-hooks/exhaustive-deps
  const passageText = useMemo(() => passage?.verses.map(v => v.text).join(' ') ?? '', [passage]);
  const verseText = (n: number) => passage?.verses.find(v => v.number === n)?.text.trim().replace(/^[“”"‘’']+|[“”"‘’']+$/g, '') ?? '';

  const method = session ? getMethod(session.methodId) : undefined;
  const step: StudyStep | undefined = method && session ? method.steps[session.stepIndex] : undefined;
  const here = !!session && session.passage.book === book && session.passage.chapter === chapter;
  /** The tapped verse, if it's in the study's passage */
  const tapped = session && focusVerse && session.passage.book === book && focusVerse.chapter === session.passage.chapter ? focusVerse.verse : null;

  // A verse tapped in the reader answers a "pick a verse" step
  useEffect(() => {
    if (!session || step?.kind !== 'pick-verse' || !tapped) return;
    if (session.verse?.number === tapped) return;
    update({ verse: { number: tapped, text: verseText(tapped) } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tapped]);
  // The verse text arrives after the tap (first load): fill it in
  useEffect(() => {
    if (session?.verse && !session.verse.text && passage) update({ verse: { ...session.verse, text: verseText(session.verse.number) } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passage]);

  // ---- Word study: the original word behind a chosen English word ----
  const [candidates, setCandidates] = useState<{ verse: number; words: OriginalWord[]; all: OriginalWord[] } | null>(null);
  const pickWord = async (english: string, verse: number) => {
    update({ word: english, original: undefined });
    setCandidates(null);
    if (!session) return;
    try {
      const all = await getVerseWords(session.passage.book, session.passage.chapter, verse);
      const matches = matchWordsByGloss(all, english);
      if (matches.length === 1) {
        const w = matches[0];
        update({ original: { strong: w.strong, word: w.original, translit: w.translit, gloss: w.gloss, verse } });
      } else {
        setCandidates({ verse, words: matches, all });
      }
    } catch {
      /* original text unavailable: an English-only word study still works */
    }
  };

  // ============ Views ============

  // No study open: choose a method (or pick up one in progress)
  if (!session || !method || !step) {
    if (view === 'all') return <AllStudies onBack={() => setView('methods')} onOpen={openStudy} />;
    if (view === 'person') {
      return (
        <PersonChooser
          book={book}
          chapter={chapter}
          onBack={() => setView('methods')}
          onStart={(person, id, passage) => {
            if (passage && (passage.book !== book || passage.chapter !== chapter)) onGoTo(passage);
            start('character', { person, characterId: id }, passage ?? { book, chapter });
          }}
        />
      );
    }
    return (
      <MethodList
        book={book}
        chapter={chapter}
        onChoose={id => (id === 'character' ? setView('person') : start(id))}
        onResume={s => open(s)}
        onAllStudies={() => setView('all')}
      />
    );
  }

  // Finished
  if (session.status === 'complete') {
    return (
      <Summary
        session={session}
        onAnother={() => open(null)}
        onDone={() => {
          open(null);
          onDone();
        }}
        onOpenJournal={() => navigate('/journal', { state: { entryId: session.journalEntryId } })}
      />
    );
  }

  // A step
  const label = passageLabel(session.passage);
  const verseWords = tapped ? wordsOf(verseText(tapped)) : [];
  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-[13px] text-foreground/60">
          <span className="font-medium text-foreground/85">{method.name}</span> · {session.person ? `${session.person} · ` : ''}
          {label}
        </p>
        <button
          type="button"
          onClick={() => open(null)}
          title="Leave this study (it's saved; pick it up any time)"
          aria-label="Leave this study"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-foreground/45 hover:bg-foreground/[0.06] hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {!here && (
        <button
          type="button"
          onClick={() => onGoTo({ book: session.passage.book, chapter: session.passage.chapter })}
          className="mb-4 flex w-full items-center justify-between gap-2 rounded-xl border border-border/50 bg-foreground/[0.03] px-3.5 py-2.5 text-left text-[13px] text-foreground/70 hover:bg-foreground/[0.05]"
        >
          This study is on {label}. Go there to tap its verses.
          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      )}

      <StudyStepCard
        method={method}
        session={session}
        passageLabel={label}
        passageText={passageText}
        onChange={update}
        onBack={() => update({ stepIndex: Math.max(0, session.stepIndex - 1) })}
        onNext={() => {
          // The verse was tapped for this step: its menu closes (the verse stays marked as the study's)
          if (step.kind === 'pick-verse' || step.kind === 'pick-word') onClearSelection();
          if (session.stepIndex >= method.steps.length - 1) open(finishSession(session));
          else update({ stepIndex: session.stepIndex + 1 });
        }}
        onAskSophia={s => onAskSophia(studyHintPrompt(session, s))}
        candidates={candidates}
        onChooseOriginal={(w, verse) => {
          update({ original: { strong: w.strong, word: w.original, translit: w.translit, gloss: w.gloss, verse } });
          setCandidates(null);
        }}
        passageWhere="the reader"
        wordPicker={
          step.kind === 'pick-word' ? (
            <div className={session.word ? 'mt-3' : ''}>
              {tapped ? (
                <>
                  <p className="mb-1.5 text-xs text-foreground/55">{session.word ? 'Or choose another word' : 'Choose a word'} from v. {tapped}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {verseWords.map((w, i) => (
                      <button
                        key={`${w}-${i}`}
                        type="button"
                        onClick={() => void pickWord(w, tapped)}
                        className={`rounded-full border px-2.5 py-1 font-serif text-[15px] transition-colors ${
                          session.word === w ? 'border-foreground/50 bg-foreground/[0.08] text-foreground' : 'border-border/50 text-foreground/75 hover:bg-foreground/[0.05]'
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                !session.word && (
                  <p className="rounded-xl border border-dashed border-border/60 px-4 py-3 text-sm text-foreground/50">
                    Tap a verse in the reader, then choose its word here.
                  </p>
                )
              )}
            </div>
          ) : undefined
        }
      />
    </div>
  );
}

/** The words of a verse, as someone would pick them (punctuation off, no repeats) */
function wordsOf(text: string): string[] {
  const seen = new Set<string>();
  return text
    .split(/\s+/)
    .map(w => w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''))
    .filter(w => w.length > 1 && !seen.has(w.toLowerCase()) && seen.add(w.toLowerCase()));
}

// ============ Choosing a method ============

function MethodList({
  book,
  chapter,
  onChoose,
  onResume,
  onAllStudies,
}: {
  book: string;
  chapter: number;
  onChoose: (methodId: string) => void;
  onResume: (s: StudySession) => void;
  onAllStudies: () => void;
}) {
  const label = `${one(book)} ${chapter}`;
  const isDarkMode = useDarkMode();

  // Starting over loses what they wrote: ask first, unless they've said not to
  const [confirm, setConfirm] = useState<{ session: StudySession; methodId: string } | null>(null);
  const [dontAsk, setDontAsk] = useState(false);
  const startOver = (session: StudySession, methodId: string) => {
    deleteSession(session.id);
    onChoose(methodId);
  };
  const askStartOver = (session: StudySession, methodId: string) => {
    if (skipStartOverCheck()) startOver(session, methodId);
    else {
      setDontAsk(false);
      setConfirm({ session, methodId });
    }
  };
  // Studies of this chapter still in progress
  const inProgress = getSessions()
    .sort((x, y) => y.updatedAt.localeCompare(x.updatedAt))
    .filter(s => s.status === 'in-progress' && s.passage.book === book && s.passage.chapter === chapter);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-2 py-3">
      <div data-tour-id="guided-methods" className="px-3 pb-3">
        <p className="font-serif text-xl text-foreground/90">Study {label}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-foreground/55">Choose a way in. Each one goes step by step, and always asks what the passage shows about God.</p>
      </div>

      <ul className="flex flex-col">
        {suggestedMethods().map((m, i) => {
          // The latest unfinished study with this method, here: continue it from its row
          const open = inProgress.find(s => s.methodId === m.id);
          return (
            <li key={m.id} className="group flex items-center gap-2 rounded-xl px-3 py-3 hover:bg-foreground/[0.04]">
              <button type="button" onClick={() => onChoose(m.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-medium text-foreground/90">
                    {m.name}
                    {i === 0 && <span className="rounded-full bg-foreground/[0.07] px-2 py-px text-[10px] font-normal text-foreground/55">Suits how you learn</span>}
                  </span>
                  <span className="block truncate text-xs text-foreground/50">
                    {open ? `${open.person ? `${open.person} · ` : ''}Step ${open.stepIndex + 1} of ${m.steps.length} · ${m.steps[open.stepIndex]?.title}` : m.tagline}
                  </span>
                </span>
                {!open && (
                  <span className="flex shrink-0 items-center gap-1 text-[11px] text-foreground/40">
                    <Clock className="h-3 w-3" /> {m.minutes.replace(' per passage', '')}
                  </span>
                )}
              </button>
              {open ? (
                <button
                  type="button"
                  onClick={() => onResume(open)}
                  className="shrink-0 rounded-full border border-border/70 px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:border-foreground/30 hover:bg-foreground/[0.04] hover:text-foreground"
                  title="Pick up where you left off (the row starts a new one)"
                >
                  Continue
                </button>
              ) : null}
              {open ? (
                // Start over: drop the unfinished one and begin the method fresh
                <Tooltip delayDuration={150}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => askStartOver(open, m.id)}
                      aria-label={`Start ${m.name} over`}
                      className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border border-border/70 text-foreground/60 transition-colors hover:border-foreground/30 hover:bg-foreground/[0.04] hover:text-foreground"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipPortal>
                    <TooltipContent side="top" className="z-[200] text-xs">
                      Start over
                    </TooltipContent>
                  </TooltipPortal>
                </Tooltip>
              ) : (
                <ChevronRight className="h-4 w-4 shrink-0 text-foreground/30 group-hover:text-foreground/60" />
              )}
            </li>
          );
        })}
      </ul>

      <AlertDialog open={!!confirm} onOpenChange={o => !o && setConfirm(null)}>
        {/* The dialog renders outside the app's theme wrapper, so carry the theme in */}
        <AlertDialogContent className={`max-w-[400px] rounded-2xl font-sans${isDarkMode ? ' dark' : ''}`}>
          <AlertDialogHeader>
            <AlertDialogTitle>Start this study over?</AlertDialogTitle>
            <AlertDialogDescription>
              You'll begin {confirm ? getMethod(confirm.methodId)?.name : ''} again from the first step, and everything you wrote last time will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground/70">
            <Checkbox checked={dontAsk} onCheckedChange={v => setDontAsk(v === true)} />
            Don't ask me again
          </label>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (dontAsk) setSkipStartOverCheck();
                if (confirm) startOver(confirm.session, confirm.methodId);
                setConfirm(null);
              }}
            >
              Start over
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <button type="button" data-tour-id="all-studies" onClick={onAllStudies} className="mx-3 mt-3 text-xs text-foreground/50 underline-offset-4 hover:text-foreground hover:underline">
        All your studies
      </button>
    </div>
  );
}

// ============ Character study: who, in this chapter ============

function PersonChooser({
  book,
  chapter,
  onBack,
  onStart,
}: {
  book: string;
  chapter: number;
  onBack: () => void;
  onStart: (person: string, characterId?: string, passage?: { book: string; chapter: number }) => void;
}) {
  const [name, setName] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const finished = getSessions().filter(s => s.methodId === 'character' && s.status === 'complete');
  const isDone = (id: string, p: { book: string; chapter: number }) => finished.some(s => s.characterId === id && s.passage.book === p.book && s.passage.chapter === p.chapter);
  const label = `${one(book)} ${chapter}`;
  // People we have a full study for whose story includes this chapter
  const here = BIBLE_CHARACTERS.filter(c => c.passages.some(p => p.book === book && p.chapter === chapter));

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
      <button type="button" onClick={onBack} className="mb-3 text-[13px] text-foreground/55 hover:text-foreground">
        ‹ All methods
      </button>
      <p className="font-serif text-xl text-foreground/90">Character study</p>
      <p className="mt-1 mb-4 text-[13px] leading-relaxed text-foreground/55">Follow someone in {label} and watch what God does in their story.</p>

      {here.length > 0 && (
        <ul className="mb-4 flex flex-col gap-1">
          {here.map(c => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onStart(c.name, c.id)}
                className="group flex w-full items-center gap-3 rounded-xl border border-border/40 px-3 py-2.5 text-left hover:bg-foreground/[0.04]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground/[0.05]">
                  <User className="h-4 w-4 text-foreground/45" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-foreground/90">{c.name}</span>
                  <span className="block truncate text-xs text-foreground/50">{c.passages.find(p => p.book === book && p.chapter === chapter)?.title}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-foreground/30 group-hover:text-foreground/60" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        className="flex gap-2"
        onSubmit={e => {
          e.preventDefault();
          if (name.trim()) onStart(name.trim());
        }}
      >
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder={here.length ? 'Or someone else, by name' : `Someone in ${label}, by name`}
          aria-label="Name of the person to study"
          className="min-w-0 flex-1 rounded-full border border-border/50 bg-foreground/[0.03] px-3.5 py-2 text-sm outline-none focus:border-foreground/30"
        />
        <button type="submit" disabled={!name.trim()} className="rounded-full bg-foreground px-4 py-2 text-sm text-background disabled:opacity-40">
          Start
        </button>
      </form>

      {/* Everyone with a full study: follow them through Scripture, a passage at a time */}
      <p className="mt-7 mb-2 text-[11px] uppercase tracking-[0.14em] text-foreground/45">Follow someone through Scripture</p>
      <ul className="flex flex-col">
        {BIBLE_CHARACTERS.map(c => {
          const expanded = openId === c.id;
          const done = c.passages.filter(p => isDone(c.id, p)).length;
          return (
            <li key={c.id} className="border-b border-border/30 last:border-0">
              <button type="button" onClick={() => setOpenId(expanded ? null : c.id)} aria-expanded={expanded} className="flex w-full items-center gap-3 py-2.5 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-foreground/90">{c.name}</span>
                  <span className="block truncate text-xs text-foreground/50">{c.summary}</span>
                </span>
                <span className="shrink-0 text-[11px] text-foreground/45">
                  {done}/{c.passages.length}
                </span>
                <ChevronDown className={`h-4 w-4 shrink-0 text-foreground/40 transition-transform ${expanded ? 'rotate-180' : ''}`} />
              </button>
              {expanded && (
                <ul className="pb-2">
                  {c.passages.map(p => (
                    <li key={`${p.book}-${p.chapter}`}>
                      <button
                        type="button"
                        onClick={() => onStart(c.name, c.id, { book: p.book, chapter: p.chapter })}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-foreground/[0.04]"
                      >
                        <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${isDone(c.id, p) ? 'border-transparent bg-hl-green text-white' : 'border-border'}`}>
                          {isDone(c.id, p) && <Check className="h-2.5 w-2.5" />}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[13px] text-foreground/80">{p.title}</span>
                        <span className="shrink-0 text-xs text-foreground/45">{passageLabel(p)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ============ Every study ============

function AllStudies({ onBack, onOpen }: { onBack: () => void; onOpen: (s: StudySession) => void }) {
  const isDarkMode = useDarkMode();
  const [sessions, setSessions] = useState(() => getSessions().sort((x, y) => y.updatedAt.localeCompare(x.updatedAt)));
  const [removing, setRemoving] = useState<StudySession | null>(null);
  const inProgress = sessions.filter(s => s.status === 'in-progress');
  const finished = sessions.filter(s => s.status === 'complete');
  const when = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  const Row = ({ s }: { s: StudySession }) => {
    const m = getMethod(s.methodId);
    if (!m) return null;
    return (
      <li className="group flex items-center gap-2 rounded-xl px-3 py-2.5 hover:bg-foreground/[0.04]">
        <button type="button" onClick={() => onOpen(s)} className="flex min-w-0 flex-1 flex-col text-left">
          <span className="truncate text-sm font-medium text-foreground/90">
            {passageLabel(s.passage)}
            <span className="font-normal text-foreground/50"> · {m.name}{s.person ? ` · ${s.person}` : ''}</span>
          </span>
          <span className="truncate text-xs text-foreground/50">
            {s.status === 'complete' ? `Finished ${when(s.completedAt ?? s.updatedAt)}` : `Step ${s.stepIndex + 1} of ${m.steps.length} · ${m.steps[s.stepIndex]?.title} · ${when(s.updatedAt)}`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setRemoving(s)}
          aria-label={`Delete the ${m.name} study of ${passageLabel(s.passage)}`}
          title="Delete"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-foreground/35 opacity-0 transition-opacity hover:bg-foreground/[0.06] hover:text-foreground group-hover:opacity-100 focus-visible:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
        <ChevronRight className="h-4 w-4 shrink-0 text-foreground/30" />
      </li>
    );
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-2 py-3">
      <button type="button" onClick={onBack} className="mx-3 mb-3 text-[13px] text-foreground/55 hover:text-foreground">
        ‹ All methods
      </button>
      <p className="px-3 pb-3 font-serif text-xl text-foreground/90">Your studies</p>
      {sessions.length === 0 && <p className="px-3 text-[13px] leading-relaxed text-foreground/55">Studies you start show up here, so you can pick them up or look back on them.</p>}
      {inProgress.length > 0 && (
        <>
          <p className="px-3 pb-1 text-[11px] uppercase tracking-[0.14em] text-foreground/45">In progress</p>
          <ul className="mb-4 flex flex-col">
            {inProgress.map(s => (
              <Row key={s.id} s={s} />
            ))}
          </ul>
        </>
      )}
      {finished.length > 0 && (
        <>
          <p className="px-3 pb-1 text-[11px] uppercase tracking-[0.14em] text-foreground/45">Finished</p>
          <ul className="flex flex-col">
            {finished.map(s => (
              <Row key={s.id} s={s} />
            ))}
          </ul>
        </>
      )}

      <AlertDialog open={!!removing} onOpenChange={o => !o && setRemoving(null)}>
        <AlertDialogContent className={`max-w-[400px] rounded-2xl font-sans${isDarkMode ? ' dark' : ''}`}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this study?</AlertDialogTitle>
            <AlertDialogDescription>
              {removing?.status === 'complete'
                ? 'It comes off this list. The copy saved in your journal stays.'
                : "What you've written so far will be lost."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (removing) {
                  deleteSession(removing.id);
                  if (readActive()?.id === removing.id) writeActive(null);
                  setSessions(prev => prev.filter(x => x.id !== removing.id));
                }
                setRemoving(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ============ Finished ============

function Summary({ session, onAnother, onDone, onOpenJournal }: { session: StudySession; onAnother: () => void; onDone: () => void; onOpenJournal: () => void }) {
  const method = getMethod(session.methodId)!;
  const label = passageLabel(session.passage);
  const vars = { person: session.person, word: session.word, passage: label };
  const attributes = session.attributeIds.map(id => getAttribute(id)?.name).filter(Boolean);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-5 py-5">
      <p className="mb-1 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-foreground/45">
        <Check className="h-3.5 w-3.5" /> Study complete
      </p>
      <p className="font-serif text-2xl leading-snug text-foreground/90">
        {method.name} · {session.person ? `${session.person} · ` : ''}
        {label}
      </p>
      <p className="mt-1 mb-5 flex items-center gap-1.5 text-[13px] text-foreground/55">
        <NotebookPen className="h-3.5 w-3.5" /> Saved to your journal
        {attributes.length > 0 && <> · added to Portraits of God</>}
      </p>

      {session.verse && (
        <blockquote className="mb-5 rounded-xl border border-border/40 bg-foreground/[0.03] px-4 py-3 font-serif text-[17px] leading-relaxed text-foreground/85">
          “{session.verse.text}” <span className="font-sans text-xs text-foreground/45">{label}:{session.verse.number}</span>
        </blockquote>
      )}
      {session.word && <p className="mb-5 font-serif text-xl text-foreground/85">Word: “{session.word}”</p>}

      <div className="mb-6 space-y-4">
        {method.steps.map(step => {
          const answer = session.answers[step.id]?.trim();
          if (!answer) return null;
          return (
            <div key={step.id}>
              <p className="mb-0.5 text-[11px] uppercase tracking-[0.14em] text-foreground/45">{step.title}</p>
              <p className="mb-1 text-[13px] text-foreground/55">{fillTemplate(step.prompt, vars)}</p>
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-foreground/85">{answer}</p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onDone} className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90">
          Done
        </button>
        <button type="button" onClick={onOpenJournal} className="rounded-full border border-border/60 px-4 py-2 text-sm text-foreground/75 hover:bg-foreground/[0.04]">
          Open in journal
        </button>
        <button type="button" onClick={onAnother} className="rounded-full border border-border/60 px-4 py-2 text-sm text-foreground/75 hover:bg-foreground/[0.04]">
          Another study
        </button>
        {/* Leaders and group members: the same study as questions for a group (their own answers left out) */}
        {['lead', 'group', 'both'].includes(getExperience().sharing) && (
          <button
            type="button"
            onClick={() => {
              navigator.clipboard
                ?.writeText(groupGuide(session.methodId, session.passage, session.person, session.word))
                .then(() => toast.success('Copied: the study as questions for your group'))
                .catch(() => toast.error('Couldn’t copy. Please try again.'));
            }}
            className="rounded-full border border-border/60 px-4 py-2 text-sm text-foreground/75 hover:bg-foreground/[0.04]"
          >
            Copy for your group
          </button>
        )}
      </div>
    </div>
  );
}
