// ============ Behind the Text with Sophia ============
//
// Sophia teaches through a passage in a few stops, drawing on the study tools
// (setting, original words, cross-references, notes, commentary, footnotes,
// places). Each stop names its sources (tap one to open that tool), and some
// stops ask you a question to answer in your own words. It ends with what the
// passage shows about God, then a short debrief you can skip. Everything you
// write is saved to this teaching's own journal page.
//
// Audio: Sophia's recorded voice, played like a podcast (play, pause, speed, skip). The sentence she's
// saying lights up as she says it (timed from the recording's own pauses), and the verses she names or
// quotes light up in the reader.

import { getExperience } from '@/lib/experience';
import { getTerms, type Term } from '@/lib/teaching/terms';
import { getGroupQuestions, type GroupStep } from '@/lib/teaching/group';
import { GroupQuestions } from './GroupQuestions';
import { TeachOutline } from './TeachOutline';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Asterisk,
  BookOpen,
  Check,
  ExternalLink,
  History,
  Languages,
  Link2,
  Loader2,
  Map as MapIcon,
  MessageSquareOff,
  MessageSquareText,
  NotebookPen,
  NotebookText,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  SkipBack,
  SkipForward,
  Sparkles,
  X,
  Presentation,
} from 'lucide-react';
import type { BibleReference } from '@/lib/bibleApi';
import { externalLinks } from '@/lib/teaching/generate';
import { getNarration, type NarrationStep } from '@/lib/teaching/narration';
import { loadSpoken, spokenAt, versesSpoken, type SpokenSentence } from '@/lib/teaching/spokenTiming';
import { norm, Spoken, SpokenContext, TermsContext } from './Spoken';
import { cardParas, getSermon, partAt, type Sermon } from '@/lib/teaching/sermon';
import {
  chapterRecapData,
  chapterSessionId,
  completeTeaching,
  finishDebrief,
  getSession,
  openChapterSession,
  openSession,
  saveAnswer,
  saveDebrief,
  savePosition,
  type TeachingSession,
} from '@/lib/teaching/session';
import type { SourceKind, Teaching, TeachingMark, TeachingSource } from '@/lib/teaching/types';
import { ThreadIcon } from '@/components/discovery/ThreadIcon';
import { BibleLine } from '@/components/patterns/BibleLine';
import { StepIntoMoment } from '@/components/timewalk/StepIntoMoment';
import { biblePosition } from '@/lib/patterns/views';
import { useNavigate } from 'react-router-dom';
import { QuestionCard, useScholarNotes } from '@/components/scholars/ScholarQuestions';
import { questionsFor } from '@/lib/scholars';

export type StudyToolId = 'crossrefs' | 'original' | 'notes' | 'footnotes' | 'setting' | 'places' | 'scholars';

const ACCENT = 'text-[#3977C4] dark:text-[#79A4D8]';
const LABEL = `text-[11px] font-semibold uppercase tracking-[0.14em] ${ACCENT}`;

const SOURCE_ICON: Record<SourceKind, typeof Link2> = {
  setting: History,
  original: Languages,
  crossref: Link2,
  notes: NotebookText,
  commentary: BookOpen,
  footnote: Asterisk,
  place: MapIcon,
};
const SOURCE_TOOL: Record<SourceKind, StudyToolId | null> = {
  setting: 'setting',
  original: 'original',
  crossref: null,
  notes: 'notes',
  commentary: 'notes',
  footnote: 'footnotes',
  place: 'places',
};

type Step = { kind: 'intro' } | { kind: 'stop'; index: number } | { kind: 'thread' } | { kind: 'god' } | { kind: 'debrief' } | { kind: 'done' };

/** What the reader shows: these verses in focus, with this stop's drawings */
export type ReaderFocus = { verses: [number, number]; marks: TeachingMark[] } | null;

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
/** About 150 words a minute, the pace of a calm narrator */
const secondsFor = (paragraphs: string[]) => Math.max(6, (paragraphs.reduce((n, p) => n + words(p), 0) / 150) * 60);

export function BehindTheText({
  teaching,
  pending,
  onProgress,
  notesOpen,
  onToggleNotes,
  onRetry,
  onClose,
  onFocus,
  onSpeaking,
  onGoTo,
  onOpenTool,
  next,
  chapterLastVerse,
  chapterComplete,
  onOpenJournal,
}: {
  teaching: Teaching | null;
  /** Sophia is writing it (or couldn't) */
  pending: { label: string; error?: string } | null;
  onRetry: () => void;
  onClose: () => void;
  /** Light up these verses in the reader, with their drawings */
  onFocus: (focus: ReaderFocus) => void;
  /** While Sophia reads aloud: the verses the sentence she's saying is about (empty when general; null when quiet) */
  onSpeaking?: (verses: number[] | null, reading?: boolean) => void;
  onGoTo: (ref: BibleReference) => void;
  onOpenTool: (tool: StudyToolId, verse?: number) => void;
  /** The next block of the chapter */
  next: { label: string; go: () => void } | null;
  chapterLastVerse: number | null;
  /** Every block of this chapter is finished: a chapter recap is ready */
  chapterComplete: boolean;
  onOpenJournal: (sessionId: string) => void;
  /** Something was finished (so the page can check the chapter recap) */
  onProgress?: () => void;
  /** Sophia's notes laid out open around the passage, or collapsed to tap-to-open */
  notesOpen?: boolean;
  onToggleNotes?: () => void;
}) {
  if (!teaching) {
    return (
      <div className="flex flex-1 flex-col gap-4 px-5 py-6">
        <Header label={pending?.label ?? ''} onClose={onClose} />
        {pending?.error ? (
          <div className="flex flex-col gap-3">
            <p className="font-playfair text-[22px] leading-snug text-foreground">Sophia couldn’t finish this one</p>
            <p className="text-sm leading-relaxed text-foreground/65">{pending.error}</p>
            <div className="flex gap-2">
              <button type="button" onClick={onRetry} className="h-9 rounded-full bg-foreground px-4 text-[13px] font-medium text-background">
                Try again
              </button>
              <button type="button" onClick={onClose} className="h-9 rounded-full border border-foreground/20 px-4 text-[13px]">
                Close
              </button>
            </div>
          </div>
        ) : (
          <Preparing />
        )}
      </div>
    );
  }
  return <Teacher key={teaching.id} {...{ teaching, onClose, onFocus, onSpeaking, onGoTo, onOpenTool, next, chapterLastVerse, chapterComplete, onOpenJournal, onProgress, notesOpen, onToggleNotes }} />;
}

/** The first time a passage is taught, Sophia writes it (usually 10–30 seconds) */
function Preparing() {
  const [long, setLong] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setLong(true), 20000);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2.5 text-sm text-foreground/65">
        <Loader2 className="size-4 shrink-0 animate-spin" /> Sophia is preparing the teaching: reading the notes, the original words and the commentaries…
      </div>
      <p className="text-[12px] text-foreground/45">
        {long ? 'Still writing. The first time a passage is taught can take up to a minute; after that it opens instantly for everyone.' : 'Each passage is written once, then opens instantly.'}
      </p>
    </div>
  );
}

function Header({
  label,
  onClose,
  progress,
  notes,
  onTeach,
}: {
  label: string;
  onClose: () => void;
  progress?: { at: number; of: number };
  /** The notes-on-the-page toggle */
  notes?: { open: boolean; onToggle: () => void };
  /** "Teach this": an outline for a sermon or lesson (for those who teach) */
  onTeach?: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className={`flex items-center gap-1.5 ${LABEL}`}>
          <Sparkles className="size-3.5" aria-hidden /> Behind the Text with Sophia
        </p>
        <p className="mt-1 text-[13px] text-foreground/55">{label}</p>
        {progress && (
          <div className="mt-2.5 flex gap-1" aria-label={`Step ${progress.at + 1} of ${progress.of}`}>
            {Array.from({ length: progress.of }).map((_, i) => (
              <span key={i} className={`h-1 flex-1 rounded-full ${i <= progress.at ? 'bg-foreground/70' : 'bg-foreground/15'}`} />
            ))}
          </div>
        )}
      </div>
      <div className="-mr-1.5 -mt-1 flex shrink-0 items-center gap-0.5">
      {onTeach && (
        <button type="button" onClick={onTeach} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] text-foreground/60 hover:bg-foreground/[0.06] hover:text-foreground">
          <Presentation className="size-3.5" /> Teach this
        </button>
      )}
      {notes && (
        <button
          type="button"
          onClick={notes.onToggle}
          aria-pressed={notes.open}
          title={notes.open ? 'Collapse the notes (tap a marked phrase to open one)' : 'Show all the notes on the page'}
          className="flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] text-foreground/60 hover:bg-foreground/[0.06] hover:text-foreground"
        >
          {notes.open ? <MessageSquareOff className="size-4" /> : <MessageSquareText className="size-4" />}
          {notes.open ? 'Collapse notes' : 'Show notes'}
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label="End Behind the Text"
        title="End Behind the Text"
        className="flex size-8 shrink-0 items-center justify-center rounded-full text-foreground/50 hover:bg-foreground/[0.06] hover:text-foreground"
      >
        <X className="size-4" />
      </button>
      </div>
    </div>
  );
}

function Teacher({
  teaching: t,
  onClose,
  onFocus,
  onSpeaking,
  onGoTo,
  onOpenTool,
  next,
  chapterLastVerse,
  chapterComplete,
  onOpenJournal,
  onProgress,
  notesOpen,
  onToggleNotes,
}: {
  teaching: Teaching;
  onClose: () => void;
  onFocus: (focus: ReaderFocus) => void;
  onSpeaking?: (verses: number[] | null, reading?: boolean) => void;
  onGoTo: (ref: BibleReference) => void;
  onOpenTool: (tool: StudyToolId, verse?: number) => void;
  next: { label: string; go: () => void } | null;
  chapterLastVerse: number | null;
  chapterComplete: boolean;
  onOpenJournal: (sessionId: string) => void;
  onProgress?: () => void;
  notesOpen?: boolean;
  onToggleNotes?: () => void;
}) {
  // Opening it starts its journal page
  const [session, setSession] = useState<TeachingSession>(() => openSession(t));
  // Where scholars differ on this chapter (only real, documented questions; often none)
  const scholars = useScholarNotes(t.book, t.chapter);
  const steps: Step[] = useMemo(
    () => [
      { kind: 'intro' },
      ...t.stops.map((_, index) => ({ kind: 'stop' as const, index })),
      ...(t.thread ? [{ kind: 'thread' as const }] : []),
      { kind: 'god' },
      { kind: 'debrief' },
      { kind: 'done' },
    ],
    [t]
  );
  // Picks up where they were (after switching to Read, opening a tool, or coming back from the journal)
  const [at, setAt] = useState(() => (session.debriefDone ? 0 : Math.min(session.position ?? 0, steps.length - 1)));
  useEffect(() => savePosition(t.id, at), [t.id, at]);
  const [recap, setRecap] = useState(false);
  const step = steps[at];
  const teachSteps = steps.length - 2; // intro, stops, god (the debrief and finish aren't narrated)

  // The reader follows along
  useEffect(() => {
    // At a stop, its verses and its drawings; otherwise the whole passage, plain
    if (step.kind === 'stop') onFocus({ verses: t.stops[step.index].verses, marks: t.stops[step.index].marks ?? [] });
    else onFocus({ verses: [t.start, t.end], marks: [] });
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onFocus(null), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Reaching what it shows about God finishes the teaching (the debrief is extra)
  useEffect(() => {
    if (step.kind === 'god' || step.kind === 'debrief' || step.kind === 'done') {
      const s = completeTeaching(t);
      if (s) setSession(s);
      onProgress?.();
    }
  }, [step.kind]); // eslint-disable-line react-hooks/exhaustive-deps

  const narrated =
    step.kind === 'intro'
      ? [t.title, t.intro, ...(t.context?.paragraphs ?? [])]
      : step.kind === 'stop'
        ? t.stops[step.index].paragraphs
        : step.kind === 'thread' && t.thread
          ? [t.thread.sub, ...t.thread.rows.map(r => r.note), t.thread.end.finale].filter(Boolean)
          : step.kind === 'god'
            ? t.god.paragraphs
            : [];
  const question = step.kind === 'stop' ? t.stops[step.index].question : step.kind === 'god' ? t.god.question : undefined;
  const answerKey = step.kind === 'stop' ? t.stops[step.index].id : 'god';

  // ---- The player: Sophia's voice (Sage), recorded once per step and shared ----
  const narrationStep: NarrationStep | null =
    step.kind === 'intro' ? 'intro' : step.kind === 'stop' ? (t.stops[step.index].id as NarrationStep) : step.kind === 'thread' ? 'thread' : step.kind === 'god' ? 'god' : null;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  /** Keep playing into the next step (set when a step ends while playing) */
  const autoplay = useRef(false);
  /** The step the player is on now (a late load for an earlier step is ignored) */
  const stepMark = useRef('');
  const duration = audioDuration || secondsFor(narrated);
  /** When each sentence of this step's recording is spoken (worked out from the recording itself) */
  const [timing, setTiming] = useState<{ mark: string; sentences: SpokenSentence[] } | null>(null);
  /** One download for the player and the timing; the plain recording if that fails */
  const loadInto = async (audio: HTMLAudioElement, mark: string, url: string, text: string) => {
    try {
      const { src, timing: sentences } = await loadSpoken(url, text);
      if (stepMark.current !== mark) return false;
      audio.src = src;
      setTiming({ mark, sentences });
    } catch {
      if (stepMark.current !== mark) return false;
      audio.src = url;
    }
    audio.dataset.step = mark;
    return true;
  };
  /** The step taught aloud: Sophia reads a verse or two, then expounds (with when each part starts) */
  const [sermon, setSermon] = useState<{ mark: string; data: Sermon } | null>(null);
  const takeSermon = (audio: HTMLAudioElement, mark: string, data: Sermon) => {
    if (stepMark.current !== mark) return false;
    audio.src = data.url;
    audio.dataset.step = mark;
    setSermon({ mark, data });
    return true;
  };
  if (!audioRef.current && typeof Audio !== 'undefined') audioRef.current = new Audio();

  // For those who teach: "Teach this", an outline for a sermon or lesson
  const [teaching, setTeaching] = useState(false);

  // In a small group or leading one: three questions for each step to bring to the group
  const [group, setGroup] = useState<Record<string, GroupStep> | null>(null);
  useEffect(() => {
    if (!getExperience().bible.groupQuestions) return;
    let live = true;
    getGroupQuestions(t).then(x => live && setGroup(x)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [t.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const groupStepId = step.kind === 'intro' ? 'intro' : step.kind === 'stop' ? t.stops[step.index].id : step.kind === 'thread' ? 'thread' : step.kind === 'god' ? 'god' : null;
  const groupPart = step.kind === 'stop' ? `Verses ${t.stops[step.index].verses[0]}–${t.stops[step.index].verses[1]}` : step.kind === 'intro' ? 'Getting started' : step.kind === 'thread' ? 'Across the Bible' : 'What it shows about God';

  // New readers and explorers: the terms they may not know, explained where they appear
  const [terms, setTerms] = useState<Term[]>([]);
  useEffect(() => {
    if (!getExperience().plainWords) return;
    let live = true;
    getTerms(t).then(x => live && setTerms(x)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [t.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Conversation learners hear Sophia teach from the start (once, when the teaching opens)
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current || !narrationStep || !getExperience().bible.teachingAudioFirst) return;
    autoStarted.current = true;
    playStep(true);
  }, [narrationStep]); // eslint-disable-line react-hooks/exhaustive-deps

  const playStep = async (auto = false) => {
    const audio = audioRef.current;
    if (!audio || !narrationStep) return;
    setAudioError(null);
    try {
      if (audio.dataset.step !== `${t.id}:${narrationStep}`) {
        setLoadingAudio(true);
        const mark = `${t.id}:${narrationStep}`;
        // Taught aloud, verse by verse; if that can't be had, the card read aloud
        const taught = await getSermon(t, narrationStep).catch(e => {
          if ((e as { status?: number }).status === 429) throw e;
          return null;
        });
        if (taught) {
          if (!takeSermon(audio, mark, taught)) return;
        } else {
          const { url, text } = await getNarration(t, narrationStep);
          if (!(await loadInto(audio, mark, url, text))) return;
        }
      }
      audio.playbackRate = speed;
      await audio.play();
      setPlaying(true);
    } catch (e) {
      // Starting on its own and the browser said not yet: just wait for them to press play
      if (auto && (e as Error).name === 'NotAllowedError') return setPlaying(false);
      setAudioError((e as Error).message || 'Couldn’t play the narration.');
      setPlaying(false);
    } finally {
      setLoadingAudio(false);
    }
  };
  const pause = () => {
    audioRef.current?.pause();
    setPlaying(false);
  };

  // New step: stop the old recording; carry on playing if it was already
  useEffect(() => {
    const audio = audioRef.current;
    stepMark.current = narrationStep ? `${t.id}:${narrationStep}` : '';
    setElapsed(0);
    setAudioDuration(0);
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      delete audio.dataset.step;
    }
    if (autoplay.current && narrationStep) {
      autoplay.current = false;
      playStep();
    } else {
      setPlaying(false);
      // Already recorded by someone? Have it loaded and ready (no cost)
      if (audio && narrationStep) {
        const mark = `${t.id}:${narrationStep}`;
        // Only if it's already recorded (free); nothing is recorded until they press play
        getSermon(t, narrationStep, { peek: true })
          .then(data => {
            if (audio.dataset.step || stepMark.current !== mark) return;
            audio.preload = 'auto';
            if (takeSermon(audio, mark, data)) audio.load();
          })
          .catch(() => null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);

  // While listening, have the next part written and recorded so it carries straight on
  useEffect(() => {
    if (!playing) return;
    const n = steps[at + 1];
    if (!n || at + 1 >= teachSteps) return;
    const nextStep: NarrationStep | null = n.kind === 'intro' ? 'intro' : n.kind === 'stop' ? (t.stops[n.index].id as NarrationStep) : n.kind === 'thread' ? 'thread' : n.kind === 'god' ? 'god' : null;
    if (nextStep) getSermon(t, nextStep).catch(() => null);
  }, [playing, at]); // eslint-disable-line react-hooks/exhaustive-deps

  // Follow the recording: time, length, and what happens at its end
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setElapsed(audio.currentTime);
    const onMeta = () => setAudioDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onEnd = () => {
      setPlaying(false);
      // Wait for their answer at a question; otherwise go on to the next step
      if (!question && at < teachSteps - 1) {
        autoplay.current = true;
        setAt(a => a + 1);
      }
    };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('ended', onEnd);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('ended', onEnd);
    };
  }, [question, at, teachSteps]);
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed]);
  // Leaving the teaching: silence
  useEffect(() => () => audioRef.current?.pause(), []);

  // The paragraph being "read" right now
  const counts = narrated.map(words);
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  const navigate = useNavigate();
  const estimated = elapsed > 0 ? counts.findIndex(c => (acc += c) / total >= elapsed / duration) : -1;
  // The sentence being spoken, from the recording's own pauses (once it has loaded)
  const sentences = timing && timing.mark === stepMark.current ? timing.sentences : null;
  const said = sentences && (playing || elapsed > 0) ? spokenAt(sentences, elapsed) : null;
  const saidPara = said ? sentences!.filter(x => x.para === said.para).map(x => x.text).join(' ') : '';
  // Taught aloud: the part playing now (a reading, or teaching on some verses and a card paragraph)
  const parts = sermon && sermon.mark === stepMark.current ? sermon.data.segments : null;
  const part = parts && (playing || elapsed > 0) ? partAt(parts, elapsed) : null;
  const partPara = part && part.kind === 'teach' && part.para >= 0 && narrationStep ? (cardParas(t, narrationStep)[part.para] ?? '') : '';
  const spoken = parts ? (partPara ? { para: partPara, sentence: -1 } : null) : said ? { para: saidPara, sentence: said.sentence } : null;
  // The paragraph on screen it belongs to (a thread row is read as "Name. Note"; titles match none)
  const current = parts ? -1 : sentences ? (said ? narrated.findIndex(n => norm(n) === norm(saidPara) || norm(saidPara).endsWith(norm(n))) : -1) : estimated;
  const threadRow = parts ? (step.kind === 'thread' && part?.para && part.para >= 1 ? part.para - 1 : -1) : current > 0 ? current - 1 : -1;
  /** What she's doing, in a word, for the player */
  const doing = part ? (part.kind === 'read' ? `Reading ${part.from === part.to ? `verse ${part.from}` : `verses ${part.from}–${part.to}`}` : part.from ? `On ${part.from === part.to ? `verse ${part.from}` : `verses ${part.from}–${part.to}`}` : '') : '';

  /** Move to a moment in the recording */
  const seek = (time: number) => {
    const audio = audioRef.current;
    if (!audio || !audioDuration) return;
    audio.currentTime = Math.max(0, Math.min(audioDuration - 0.1, time));
    setElapsed(audio.currentTime);
  };
  const audioParts = useMemo(() => {
    if (!parts) return [];
    const span = (p: { from: number; to: number }) => (p.from === p.to ? `verse ${p.from}` : `verses ${p.from}–${p.to}`);
    let teach = 0;
    const words = (t: string, n: number) => {
      const w = t.replace(/^[“"']+/, '').split(/\s+/);
      return w.slice(0, n).join(' ') + (w.length > n ? '…' : '');
    };
    return parts.map((p, i) => ({
      start: p.start,
      end: p.end,
      reading: p.kind === 'read',
      label:
        p.kind === 'read'
          ? `Reading ${span(p)}`
          : i === parts.length - 1 && question
            ? 'A question to sit with'
            : p.from
              ? `On ${span(p)}`
              : teach++ === 0
                ? 'Opening'
                : 'Teaching',
      hint: words(p.text, 7),
    }));
  }, [parts, question]);

  // The verses she's reading or talking about, lit in the reader
  const saidKey = part ? `${stepMark.current}:p${part.start}` : said ? `${stepMark.current}:${said.para}:${said.sentence}` : '';
  useEffect(() => {
    if (!onSpeaking) return;
    if (part) {
      const mk = part.mark && step.kind === 'stop' ? t.stops[step.index].marks?.find(m => m.phrase === part.mark) : undefined;
      const vs = part.from ? Array.from({ length: part.to - part.from + 1 }, (_, i) => part.from + i) : mk ? [mk.verse] : [];
      return onSpeaking(vs, part.kind === 'read');
    }
    if (!said) return onSpeaking(null);
    onSpeaking(versesSpoken(said.text, { book: t.book, chapter: t.chapter, verses: t.verses ?? [], marks: step.kind === 'stop' ? t.stops[step.index].marks : undefined }));
  }, [saidKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onSpeaking?.(null), []); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (i: number) => {
    // Moving on while it plays keeps it playing (except into the debrief)
    autoplay.current = playing && i < teachSteps;
    setAt(Math.max(0, Math.min(steps.length - 1, i)));
    if (i >= teachSteps) pause();
  };

  if (recap && chapterLastVerse) {
    return <ChapterRecap book={t.book} chapter={t.chapter} lastVerse={chapterLastVerse} onBack={() => setRecap(false)} onClose={onClose} onOpenJournal={onOpenJournal} />;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-5 pt-4 pb-3">
        <Header
          label={`${t.label} · about ${Math.round(2 + t.stops.length * 3.5 + (t.thread ? 3 : 0) + 2.5)} minutes`}
          onClose={onClose}
          progress={{ at: Math.min(at, steps.length - 1), of: steps.length }}
          notes={onToggleNotes && t.stops.some(x => x.marks?.length) ? { open: !!notesOpen, onToggle: onToggleNotes } : undefined}
          onTeach={getExperience().bible.teachOutline ? () => setTeaching(true) : undefined}
        />
        {teaching && <TeachOutline t={t} onClose={() => setTeaching(false)} />}
      </div>

      <TermsContext.Provider value={terms}>
      <SpokenContext.Provider value={spoken}>
      <div className="home-scroll min-h-0 flex-1 overflow-y-auto border-t border-foreground/[0.08] px-5 py-5">
        {step.kind === 'intro' && (
          <div className="flex flex-col gap-3">
            <h2 className={`font-playfair text-[26px] leading-[1.15] text-foreground transition-opacity ${current === 0 || current === -1 ? '' : 'opacity-60'}`}>
              <Spoken text={t.title} />
            </h2>
            <p className={`font-scripture text-[17px] italic leading-8 text-foreground/75 transition-opacity ${current === 1 || current === -1 ? '' : 'opacity-60'}`}>
              <Spoken text={t.intro} />
            </p>
            <StepIntoMoment book={t.book} chapter={t.chapter} label="Step into this moment in TimeWalk" className={`self-start text-[13px] ${ACCENT} underline-offset-2 hover:underline`} />
            {t.context && (
              <div className="mt-1 flex flex-col gap-2 border-t border-foreground/[0.08] pt-4">
                <p className={LABEL}>For context</p>
                <p className="font-playfair text-[19px] leading-snug text-foreground">{t.context.heading}</p>
                {t.context.parts?.length ? (
                  <dl className="flex flex-col gap-3">
                    {t.context.parts.map((part, i) => (
                      <div key={part.label} className={`transition-opacity ${current === -1 || current === i + 2 ? '' : 'opacity-55'}`}>
                        <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/50">{part.label}</dt>
                        <dd className="mt-0.5 font-scripture text-[16px] leading-7 text-foreground/85">
                          <Spoken text={part.text} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  t.context.paragraphs.map((p, i) => (
                    <p key={i} className={`font-scripture text-[16px] leading-7 text-foreground/80 transition-opacity ${current === -1 || current === i + 2 ? '' : 'opacity-55'}`}>
                      <Spoken text={p} />
                    </p>
                  ))
                )}
                <button type="button" onClick={() => onOpenTool('setting')} className={`self-start text-[13px] ${ACCENT} underline-offset-2 hover:underline`}>
                  More on the setting of {t.book === 'Psalms' ? 'the Psalms' : t.book} →
                </button>
                {t.context.cites.length > 0 && (
                  <p className="flex flex-wrap gap-x-3 gap-y-1 text-[13px]">
                    {t.context.cites.map(c => (
                      <button key={c.label} type="button" onClick={() => onGoTo(c.ref)} className={`${ACCENT} underline-offset-2 hover:underline`}>
                        {c.label}
                      </button>
                    ))}
                  </p>
                )}
              </div>
            )}
            <p className="text-[13px] text-foreground/50">
              {t.stops.length} stops through {t.label}
              {t.thread ? ', the thread through Scripture,' : ','} then what it shows you about God and a short debrief. Read along, or press play.
            </p>
          </div>
        )}

        {step.kind === 'thread' && t.thread && (
          <div className="flex flex-col gap-3">
            <p className={LABEL}>Follow the thread</p>
            <h2 className="font-playfair text-[24px] leading-snug text-foreground">
              <Spoken text={t.thread.title} />
            </h2>
            {t.thread.sub && (
              <p className="text-[15px] leading-relaxed text-foreground/70">
                <Spoken text={t.thread.sub} />
              </p>
            )}
            {/* The thread drawn across the whole Bible, stop by stop (the one being read aloud is highlighted) */}
            <div className={`mt-1 ${ACCENT}`}>
              <BibleLine
                ink="current"
                positions={t.thread.rows.map(r => biblePosition(r.cite.ref))}
                active={threadRow >= 0 ? threadRow : undefined}
                onSelect={i => onGoTo(t.thread!.rows[i].cite.ref)}
              />
            </div>
            <ol className="mt-1 flex flex-col">
              {t.thread.rows.map((r, i) => (
                <li key={`${r.to}-${i}`} className={`relative flex gap-3.5 pb-5 transition-opacity ${current === -1 || current === i + 1 ? '' : 'opacity-55'}`}>
                  {i < t.thread!.rows.length - 1 && <span aria-hidden className="absolute bottom-0 left-[17px] top-9 border-l-[1.5px] border-dashed border-[#3977C4]/60 dark:border-[#79A4D8]/60" />}
                  <span className={`relative z-[1] flex size-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-current bg-background ${ACCENT}`}>
                    <ThreadIcon name={r.icon} size={20} />
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5 pt-0.5">
                    <span className="font-playfair text-[17px] leading-tight text-foreground">
                      <Spoken text={r.to} para={`${r.to}. ${r.note}`} />
                    </span>
                    <span className="font-scripture text-[15px] leading-7 text-foreground/80">
                      <Spoken text={r.note} para={`${r.to}. ${r.note}`} offset={1} />
                    </span>
                    <button type="button" onClick={() => onGoTo(r.cite.ref)} className={`self-start text-[12px] ${ACCENT} underline-offset-2 hover:underline`}>
                      {r.cite.label}
                    </button>
                  </div>
                </li>
              ))}
            </ol>
            <div className="rounded-2xl border border-[#3977C4]/40 bg-[#3977C4]/[0.08] px-4 py-3.5">
              <p className="font-playfair text-[18px] leading-snug text-foreground">
                <Spoken text={t.thread.end.title} />
              </p>
              {t.thread.end.finale && (
                <p className="mt-1 font-scripture text-[15px] leading-7 text-foreground/80">
                  <Spoken text={t.thread.end.finale} />
                </p>
              )}
            </div>
            <a href="/patterns?view=themes" onClick={e => (e.preventDefault(), navigate('/patterns?view=themes'))} className={`self-start text-[13px] ${ACCENT} underline-offset-2 hover:underline`}>
              Walk more threads in Pattern Explorer →
            </a>
          </div>
        )}

        {step.kind === 'stop' && (
          <StopView
            stop={t.stops[step.index]}
            number={step.index + 1}
            book={t.book}
            chapter={t.chapter}
            current={current}
            onGoTo={onGoTo}
            onOpenTool={onOpenTool}
            debated={questionsFor(scholars.notes, t.stops[step.index].verses[0], t.stops[step.index].verses[1])}
          />
        )}

        {step.kind === 'god' && (
          <div className="flex flex-col gap-3">
            <p className={LABEL}>What this shows you about God</p>
            <h2 className="font-playfair text-[24px] leading-snug text-foreground">
              <Spoken text={t.god.title} />
            </h2>
            {t.god.paragraphs.map((p, i) => (
              <p key={i} className={`font-scripture text-[17px] leading-8 text-foreground/85 transition-opacity ${current === -1 || current === i ? '' : 'opacity-55'}`}>
                <Spoken text={p} />
              </p>
            ))}
          </div>
        )}

        {question && (step.kind === 'stop' || step.kind === 'god') && (
          <Question
            key={answerKey}
            question={question}
            initial={session.answers[answerKey] ?? ''}
            onSave={text => {
              const s = saveAnswer(t.id, answerKey, text);
              if (s) setSession(s);
            }}
          />
        )}

        {step.kind === 'debrief' && (
          <Debrief
            teaching={t}
            session={session}
            onChange={s => setSession(s)}
            onFinish={() => {
              const s = finishDebrief(t.id);
              if (s) setSession(s);
              go(at + 1);
            }}
          />
        )}

        {step.kind === 'done' && (
          <div className="flex flex-col gap-4">
            <p className={LABEL}>Well done</p>
            <h2 className="font-playfair text-[24px] leading-snug text-foreground">You finished {t.label}</h2>
            <p className="text-sm leading-relaxed text-foreground/65">
              Your answers{session.debriefDone ? ' and your debrief' : ''} are saved on this teaching’s journal page, and {t.label}’s stars are shining in your constellation.
            </p>
            <div className="flex flex-col gap-2">
              <button type="button" onClick={() => onOpenJournal(t.id)} className="flex h-10 items-center justify-center gap-2 rounded-full border border-foreground/20 text-[13px] font-medium hover:bg-foreground/[0.05]">
                <NotebookPen className="size-4" /> Open your journal page
              </button>
              {chapterComplete && chapterLastVerse && (
                <button type="button" onClick={() => setRecap(true)} className="flex h-10 items-center justify-center gap-2 rounded-full bg-foreground text-[13px] font-medium text-background">
                  <Sparkles className="size-4" /> Chapter recap: {t.book === 'Psalms' ? 'Psalm' : t.book} {t.chapter}
                </button>
              )}
              {next && (
                <button
                  type="button"
                  onClick={next.go}
                  className={`flex h-10 items-center justify-center gap-2 rounded-full text-[13px] font-medium ${chapterComplete ? 'border border-foreground/20 hover:bg-foreground/[0.05]' : 'bg-foreground text-background'}`}
                >
                  Keep going: {next.label} <ArrowRight className="size-4" />
                </button>
              )}
            </div>
          </div>
        )}
        {/* In a group, or leading one: questions to bring to it */}
        {group && groupStepId && group[groupStepId] && (
          <GroupQuestions group={group[groupStepId]} label={t.label} part={groupPart} leading={getExperience().sharing === 'lead'} />
        )}
      </div>

      </SpokenContext.Provider>
      </TermsContext.Provider>

      {/* The player, and stepping through */}
      <div className="shrink-0 border-t border-foreground/[0.08] px-4 py-3">
        {at < teachSteps && (
          <AudioBar
            doing={doing}
            playing={playing}
            loading={loadingAudio}
            error={audioError}
            onToggle={() => (playing ? pause() : playStep())}
            elapsed={elapsed}
            duration={duration}
            canSeek={audioDuration > 0}
            onSeek={seek}
            parts={audioParts}
            speed={speed}
            onSpeed={setSpeed}
            onBack={() => go(at - 1)}
            onForward={() => go(at + 1)}
            canBack={at > 0}
          />
        )}
        <div className={`flex items-center justify-between gap-2 ${at < teachSteps ? 'mt-2.5' : ''}`}>
          <button type="button" onClick={() => go(at - 1)} disabled={at === 0} className="flex h-9 items-center gap-1 rounded-full px-3 text-[13px] text-foreground/60 hover:text-foreground disabled:opacity-30">
            <ArrowLeft className="size-4" /> Back
          </button>
          {step.kind !== 'done' && step.kind !== 'debrief' && (
            <button type="button" onClick={() => go(at + 1)} className="flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-[13px] font-medium text-background hover:opacity-90">
              {step.kind === 'god' ? 'Debrief' : step.kind === 'intro' ? 'Begin' : 'Next'} <ArrowRight className="size-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function StopView({
  stop,
  number,
  book,
  chapter,
  current,
  onGoTo,
  onOpenTool,
  debated = [],
}: {
  stop: Teaching['stops'][number];
  number: number;
  book: string;
  chapter: number;
  current: number;
  onGoTo: (ref: BibleReference) => void;
  onOpenTool: (tool: StudyToolId, verse?: number) => void;
  /** Real open questions on these verses (none is the usual case) */
  debated?: import('@/lib/scholars').ScholarQuestion[];
}) {
  const [a, b] = stop.verses;
  const links = externalLinks(book, chapter, a);
  const openSource = (s: TeachingSource) => {
    if (s.kind === 'crossref' && s.ref) return onGoTo(s.ref);
    const tool = SOURCE_TOOL[s.kind];
    if (tool) onOpenTool(tool, s.word?.verse ?? a);
  };
  return (
    <div className="flex flex-col gap-3">
      <p className={LABEL}>
        Stop {number} · {a === b ? `verse ${a}` : `verses ${a}–${b}`}
      </p>
      <h2 className="font-playfair text-[24px] leading-snug text-foreground">
        <Spoken text={stop.title} />
      </h2>
      {stop.paragraphs.map((p, i) => (
        <p key={i} className={`font-scripture text-[17px] leading-8 text-foreground/85 transition-opacity ${current === -1 || current === i ? '' : 'opacity-55'}`}>
          <Spoken text={p} />
        </p>
      ))}
      {(stop.marks?.length ?? 0) > 0 && (
        <p className="text-[12px] text-foreground/50">Sophia marked {stop.marks!.length === 1 ? 'a phrase' : `${stop.marks!.length} phrases`} in the text, with a note for each.</p>
      )}
      {debated.length > 0 && (
        <div className="mt-1 flex flex-col gap-2" data-tour-id="teaching-scholars">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Where scholars differ</p>
          {debated.map((q, i) => (
            <QuestionCard key={i} q={q} />
          ))}
          <button type="button" onClick={() => onOpenTool('scholars', a)} className={`self-start text-[12px] ${ACCENT} underline-offset-2 hover:underline`}>
            All open questions in this chapter →
          </button>
        </div>
      )}
      {stop.sources.length > 0 && (
        <div className="mt-1 flex flex-col gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Behind this stop</p>
          <div className="flex flex-wrap gap-1.5">
            {stop.sources.map((s, i) => {
              const Icon = SOURCE_ICON[s.kind];
              const canOpen = s.kind === 'crossref' ? !!s.ref : !!SOURCE_TOOL[s.kind];
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => openSource(s)}
                  disabled={!canOpen}
                  title={s.word ? `${s.word.original} · ${s.word.gloss} (${s.word.strong})` : undefined}
                  className="flex items-center gap-1.5 rounded-full border border-foreground/15 px-2.5 py-1 text-[12px] text-foreground/80 transition-colors hover:bg-foreground/[0.06] disabled:cursor-default disabled:hover:bg-transparent"
                >
                  <Icon className="size-3.5 text-foreground/55" aria-hidden />
                  {s.label}
                </button>
              );
            })}
          </div>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-foreground/50">
            Check it yourself:
            <a href={links.bibleHub} target="_blank" rel="noreferrer" className="flex items-center gap-1 underline-offset-2 hover:text-foreground hover:underline">
              Bible Hub <ExternalLink className="size-3" />
            </a>
            {links.blueLetter && (
              <a href={links.blueLetter} target="_blank" rel="noreferrer" className="flex items-center gap-1 underline-offset-2 hover:text-foreground hover:underline">
                Blue Letter Bible <ExternalLink className="size-3" />
              </a>
            )}
          </p>
        </div>
      )}
    </div>
  );
}

/** Sophia asks; you answer in your own words (saved to your journal as you type) */
function Question({ question, initial, onSave }: { question: string; initial: string; onSave: (text: string) => void }) {
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(!!initial);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <div className="mt-5 flex flex-col gap-2 rounded-2xl border border-foreground/12 bg-foreground/[0.03] px-4 py-4" data-tour-id="teaching-question">
      <p className={`flex items-center gap-1.5 ${LABEL}`}>
        <Sparkles className="size-3.5" aria-hidden /> Sophia asks
      </p>
      <p className="text-[15px] leading-relaxed text-foreground/90">{question}</p>
      <textarea
        value={text}
        onChange={e => {
          const v = e.target.value;
          setText(v);
          setSaved(false);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => {
            onSave(v);
            setSaved(true);
          }, 600);
        }}
        rows={3}
        placeholder="Write what you notice…"
        className="w-full resize-none rounded-xl border border-foreground/15 bg-transparent px-3 py-2 font-scripture text-[15px] leading-relaxed text-foreground outline-none placeholder:text-foreground/35 focus:border-foreground/35"
      />
      <p className="text-[12px] text-foreground/45">{saved && text.trim() ? '✓ Saved to your journal' : 'Saved to your journal as you write'}</p>
    </div>
  );
}

/** Podcast-style controls for Sophia's narration */
type AudioPart = { start: number; end: number; label: string; reading: boolean; /** Its first few words */ hint?: string };

/** Podcast-style controls for Sophia's narration: scrub anywhere, skip 15 seconds, jump between parts */
function AudioBar({
  doing,
  playing,
  loading,
  error,
  onToggle,
  elapsed,
  duration,
  canSeek,
  onSeek,
  parts,
  speed,
  onSpeed,
  onBack,
  onForward,
  canBack,
}: {
  /** What Sophia is doing right now ("Reading verse 5") */
  doing?: string;
  playing: boolean;
  loading?: boolean;
  error?: string | null;
  onToggle: () => void;
  elapsed: number;
  duration: number;
  /** The recording is loaded, so it can be moved through */
  canSeek: boolean;
  onSeek: (t: number) => void;
  /** The readings and teaching in this step's recording */
  parts: AudioPart[];
  speed: number;
  onSpeed: (s: number) => void;
  onBack: () => void;
  onForward: () => void;
  canBack: boolean;
}) {
  const fmt = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
  const speeds = [0.75, 1, 1.25, 1.5, 2];
  const track = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [showParts, setShowParts] = useState(false);
  const shown = dragging ?? elapsed;
  const pct = (t: number) => `${Math.max(0, Math.min(100, (t / (duration || 1)) * 100))}%`;
  const timeAt = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * duration;
  };
  const partAtTime = (t: number) => [...parts].reverse().find(p => p.start <= t + 0.05);
  const current = partAtTime(elapsed);
  const skip = (d: number) => onSeek(Math.max(0, Math.min(duration - 0.5, elapsed + d)));
  const idx = current ? parts.indexOf(current) : -1;

  return (
    <div className="relative flex flex-col gap-1.5" data-tour-id="teaching-audio">
      <div className="flex items-center gap-1">
        <button type="button" onClick={onBack} disabled={!canBack} aria-label="Previous stop" title="Previous stop" className="flex size-8 items-center justify-center rounded-full text-foreground/55 hover:text-foreground disabled:opacity-30">
          <SkipBack className="size-4" />
        </button>
        <button type="button" onClick={() => skip(-15)} disabled={!canSeek} aria-label="Back 15 seconds" title="Back 15 seconds" className="relative flex size-8 items-center justify-center rounded-full text-foreground/70 hover:text-foreground disabled:opacity-30">
          <RotateCcw className="size-[18px]" />
          <span className="absolute text-[7px] font-semibold tabular-nums">15</span>
        </button>
        <button type="button" onClick={onToggle} disabled={loading} aria-label={playing ? 'Pause' : 'Play'} className="mx-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-foreground text-background hover:opacity-90 disabled:opacity-70">
          {loading ? <Loader2 className="size-4 animate-spin" /> : playing ? <Pause className="size-4" /> : <Play className="ml-0.5 size-4" />}
        </button>
        <button type="button" onClick={() => skip(15)} disabled={!canSeek} aria-label="Forward 15 seconds" title="Forward 15 seconds" className="relative flex size-8 items-center justify-center rounded-full text-foreground/70 hover:text-foreground disabled:opacity-30">
          <RotateCw className="size-[18px]" />
          <span className="absolute text-[7px] font-semibold tabular-nums">15</span>
        </button>
        <button type="button" onClick={onForward} aria-label="Next stop" title="Next stop" className="flex size-8 items-center justify-center rounded-full text-foreground/55 hover:text-foreground">
          <SkipForward className="size-4" />
        </button>

        {/* The scrubber: click or drag anywhere; the verse readings are marked along it */}
        <div className="mx-2 flex min-w-0 flex-1 flex-col gap-1">
          <div
            ref={track}
            role="slider"
            tabIndex={canSeek ? 0 : -1}
            aria-label="Position in Sophia's teaching"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(shown)}
            aria-valuetext={`${fmt(shown)} of ${fmt(duration)}${current ? `, ${current.label}` : ''}`}
            aria-disabled={!canSeek}
            onPointerDown={e => {
              if (!canSeek) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragging(timeAt(e.clientX));
            }}
            onPointerMove={e => {
              if (!canSeek) return;
              const t = timeAt(e.clientX);
              setHover(t);
              if (dragging !== null) setDragging(t);
            }}
            onPointerUp={e => {
              if (dragging === null) return;
              onSeek(timeAt(e.clientX));
              setDragging(null);
            }}
            onPointerLeave={() => setHover(null)}
            onKeyDown={e => {
              if (!canSeek) return;
              const d = e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : e.key === 'PageUp' ? 30 : e.key === 'PageDown' ? -30 : 0;
              if (d) (e.preventDefault(), skip(d));
              if (e.key === 'Home') (e.preventDefault(), onSeek(0));
              if (e.key === 'End') (e.preventDefault(), onSeek(Math.max(0, duration - 1)));
            }}
            className={`group relative flex h-4 items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#3977C4]/50 ${canSeek ? 'cursor-pointer' : 'cursor-default'}`}
          >
            <div className="relative h-1 w-full overflow-hidden rounded-full bg-foreground/15 transition-[height] group-hover:h-1.5">
              {parts
                .filter(p => p.reading)
                .map(p => (
                  <span key={p.start} className="absolute inset-y-0 bg-[#3977C4]/45 dark:bg-[#79A4D8]/45" style={{ left: pct(p.start), width: `calc(${pct(p.end)} - ${pct(p.start)})` }} />
                ))}
              <div className="absolute inset-y-0 left-0 bg-foreground/70" style={{ width: pct(shown) }} />
            </div>
            {canSeek && <span className="pointer-events-none absolute size-3 -translate-x-1/2 rounded-full bg-foreground opacity-0 shadow transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" style={{ left: pct(shown), opacity: dragging !== null ? 1 : undefined }} />}
            {canSeek && hover !== null && (
              <span className="pointer-events-none absolute bottom-5 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[11px] text-background shadow" style={{ left: pct(dragging ?? hover) }}>
                {fmt(dragging ?? hover)}
                {partAtTime(dragging ?? hover)?.label ? ` · ${partAtTime(dragging ?? hover)!.label}` : ''}
              </span>
            )}
          </div>
          <div className="flex justify-between text-[11px] tabular-nums text-foreground/45">
            <span>{fmt(shown)}</span>
            <span>-{fmt(duration - shown)}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSpeed(speeds[(speeds.indexOf(speed) + 1) % speeds.length])}
          aria-label={`Playback speed ${speed}x`}
          title="Playback speed"
          className="h-7 shrink-0 rounded-full border border-foreground/20 px-2 text-[12px] tabular-nums text-foreground/75 hover:bg-foreground/[0.05]"
        >
          {speed}×
        </button>
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-[11px] text-foreground/40">
          {error ? error : loading ? 'Sophia is preparing this part of the teaching (the first time takes about half a minute)…' : doing ? <span className="text-foreground/60">{doing}</span> : 'Listen as Sophia teaches, verse by verse. What she’s on lights up.'}
        </p>
        {canSeek && parts.length > 1 && (
          <div className="flex shrink-0 items-center gap-0.5 text-[11px] text-foreground/55">
            <button type="button" onClick={() => onSeek(idx > 0 && elapsed - parts[idx].start < 2 ? parts[idx - 1].start : (current?.start ?? 0))} aria-label="Previous part" title="Previous part" className="flex size-6 items-center justify-center rounded-full hover:bg-foreground/[0.06] hover:text-foreground">
              <ChevronLeft className="size-3.5" />
            </button>
            <button type="button" onClick={() => setShowParts(o => !o)} aria-expanded={showParts} className="rounded-full px-2 py-0.5 hover:bg-foreground/[0.06] hover:text-foreground">
              Parts {idx >= 0 ? `${idx + 1}/${parts.length}` : ''}
            </button>
            <button type="button" onClick={() => idx < parts.length - 1 && onSeek(parts[idx + 1].start)} disabled={idx >= parts.length - 1} aria-label="Next part" title="Next part" className="flex size-6 items-center justify-center rounded-full hover:bg-foreground/[0.06] hover:text-foreground disabled:opacity-30">
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Every reading and teaching part, to jump straight to */}
      {showParts && (
        <div className="absolute bottom-full right-0 z-20 mb-2 max-h-80 w-80 overflow-y-auto rounded-2xl border border-foreground/10 bg-background p-1.5 shadow-xl">
          {parts.map((p, i) => (
            <button
              key={p.start}
              type="button"
              onClick={() => (onSeek(p.start), setShowParts(false))}
              className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12px] hover:bg-foreground/[0.05] ${i === idx ? 'bg-foreground/[0.06] text-foreground' : 'text-foreground/70'}`}
            >
              {p.reading ? <BookOpen className="size-3.5 shrink-0 text-[#3977C4] dark:text-[#79A4D8]" /> : <MessageSquareText className="size-3.5 shrink-0 text-foreground/40" />}
              <span className="min-w-0 flex-1">
                <span className="block">{p.label}</span>
                {p.hint && <span className="block truncate text-[11px] text-foreground/40">{p.hint}</span>}
              </span>
              <span className="tabular-nums text-foreground/40">{fmt(p.start)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---- The debrief (after every teaching; every part can be skipped) ----

function Debrief({ teaching: t, session, onChange, onFinish }: { teaching: Teaching; session: TeachingSession; onChange: (s: TeachingSession) => void; onFinish: () => void }) {
  const d = session.debrief;
  const set = (change: Parameters<typeof saveDebrief>[1]) => {
    const s = saveDebrief(t.id, change);
    if (s) onChange(s);
  };
  const skip = (key: string) => set(x => void (x.skipped.includes(key) ? null : x.skipped.push(key)));
  const isSkipped = (key: string) => d.skipped.includes(key);
  return (
    <div className="flex flex-col gap-4" data-tour-id="teaching-debrief">
      <div>
        <p className={LABEL}>Debrief · about 5 minutes</p>
        <h2 className="mt-1 font-playfair text-[24px] leading-snug text-foreground">Make it yours</h2>
        <p className="mt-1 text-sm text-foreground/60">A few short activities to help it stay with you. Skip any of them, or all of them.</p>
      </div>

      {t.debrief.remember.map((r, i) => (
        <Activity key={`r${i}`} tag="Remember" skipped={isSkipped(`remember-${i}`)} onSkip={() => skip(`remember-${i}`)}>
          <p className="text-[15px] leading-relaxed text-foreground/90">{r.prompt}</p>
          <Reveal answer={r.answer} />
          <SavedArea initial={d.remember[i] ?? ''} placeholder="In your own words…" onSave={v => set(x => void (x.remember[i] = v))} />
        </Activity>
      ))}

      {t.debrief.word && (
        <Activity tag="One word" skipped={isSkipped('word')} onSkip={() => skip('word')}>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-playfair text-[22px] text-foreground">{t.debrief.word.original}</span>
            <span className="text-[14px] italic text-foreground/70">{t.debrief.word.translit}</span>
            <span className="text-[12px] text-foreground/45">v. {t.debrief.word.verse} · {t.debrief.word.strong}</span>
          </p>
          <p className="text-[14px] text-foreground/80">“{t.debrief.word.meaning}”. {t.debrief.word.why}</p>
          <SavedArea initial={d.word ?? ''} placeholder="What does this word show you about God?" onSave={v => set(x => void (x.word = v))} />
        </Activity>
      )}

      {t.debrief.connect && (
        <Activity tag="Connect" skipped={isSkipped('connect')} onSkip={() => skip('connect')}>
          <p className="font-scripture text-[15px] italic leading-relaxed text-foreground/80">
            “{t.debrief.connect.text}” <span className="not-italic text-foreground/50">({t.debrief.connect.label})</span>
          </p>
          <p className="text-[15px] leading-relaxed text-foreground/90">{t.debrief.connect.prompt}</p>
          <SavedArea initial={d.connect ?? ''} placeholder="How do they fit together?" onSave={v => set(x => void (x.connect = v))} />
        </Activity>
      )}

      <Activity tag="Respond" skipped={isSkipped('respond')} onSkip={() => skip('respond')}>
        <p className="text-[15px] leading-relaxed text-foreground/90">{t.debrief.respond}</p>
        <SavedArea initial={d.respond ?? ''} placeholder="A prayer, in your own words…" onSave={v => set(x => void (x.respond = v))} />
      </Activity>

      <div className="flex flex-wrap gap-2 pt-1">
        <button type="button" onClick={onFinish} className="flex h-10 items-center gap-1.5 rounded-full bg-foreground px-5 text-[13px] font-medium text-background">
          <Check className="size-4" /> Finish
        </button>
        <button type="button" onClick={onFinish} className="h-10 rounded-full px-4 text-[13px] text-foreground/60 hover:text-foreground">
          Skip the debrief
        </button>
      </div>
    </div>
  );
}

function Activity({ tag, skipped, onSkip, children }: { tag: string; skipped: boolean; onSkip: () => void; children: React.ReactNode }) {
  return (
    <div className={`flex flex-col gap-2 rounded-2xl border border-foreground/12 px-4 py-4 transition-opacity ${skipped ? 'opacity-45' : 'bg-foreground/[0.03]'}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/50">{tag}</span>
        {skipped ? <span className="text-[12px] text-foreground/45">Skipped</span> : (
          <button type="button" onClick={onSkip} className="text-[12px] text-foreground/50 hover:text-foreground">
            Skip
          </button>
        )}
      </div>
      {!skipped && children}
    </div>
  );
}

function Reveal({ answer }: { answer: string }) {
  const [open, setOpen] = useState(false);
  if (!answer) return null;
  return open ? (
    <p className="rounded-xl bg-foreground/[0.05] px-3 py-2 text-[13px] leading-relaxed text-foreground/75">Sophia: {answer}</p>
  ) : (
    <button type="button" onClick={() => setOpen(true)} className="self-start text-[12px] text-foreground/55 underline-offset-2 hover:text-foreground hover:underline">
      Show Sophia’s answer
    </button>
  );
}

function SavedArea({ initial, placeholder, onSave }: { initial: string; placeholder: string; onSave: (v: string) => void }) {
  const [text, setText] = useState(initial);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <textarea
      value={text}
      onChange={e => {
        const v = e.target.value;
        setText(v);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => onSave(v), 600);
      }}
      rows={2}
      placeholder={placeholder}
      className="w-full resize-none rounded-xl border border-foreground/15 bg-transparent px-3 py-2 font-scripture text-[15px] leading-relaxed text-foreground outline-none placeholder:text-foreground/35 focus:border-foreground/35"
    />
  );
}

// ---- The chapter recap (once every part of a chapter is finished) ----

function ChapterRecap({
  book,
  chapter,
  lastVerse,
  onBack,
  onClose,
  onOpenJournal,
}: {
  book: string;
  chapter: number;
  lastVerse: number;
  onBack: () => void;
  onClose: () => void;
  onOpenJournal: (sessionId: string) => void;
}) {
  const id = chapterSessionId(book, chapter);
  const [session, setSession] = useState(() => openChapterSession(book, chapter));
  const parts = useMemo(() => chapterRecapData(book, chapter, lastVerse), [book, chapter, lastVerse]);
  const name = `${book === 'Psalms' ? 'Psalm' : book} ${chapter}`;
  const yours = parts.flatMap(p =>
    Object.entries(p.session?.answers ?? {}).map(([k, v]) => ({ q: k === 'god' ? p.teaching.god.question : p.teaching.stops.find(s => s.id === k)?.question, a: v, where: p.teaching.label }))
  );
  const save = (key: string, v: string) => {
    const s = saveAnswer(id, key, v);
    if (s) setSession(s);
  };
  const skip = (key: string) => {
    const s = saveDebrief(id, d => void (d.skipped.includes(key) ? null : d.skipped.push(key)));
    if (s) setSession(s);
  };
  const skipped = (key: string) => session.debrief.skipped.includes(key);
  const done = !!getSession(id)?.debriefDone;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-5 pt-4 pb-3">
        <Header label={`Chapter recap · ${name}`} onClose={onClose} />
      </div>
      <div className="home-scroll min-h-0 flex-1 overflow-y-auto border-t border-foreground/[0.08] px-5 py-5" data-tour-id="teaching-recap">
        <h2 className="font-playfair text-[26px] leading-[1.15] text-foreground">What God showed you in {name}</h2>
        <ol className="mt-4 flex flex-col gap-4 border-l border-foreground/15 pl-4">
          {parts.map(p => (
            <li key={p.teaching.id} className="relative">
              <span className="absolute -left-[21px] top-1.5 size-2 rounded-full bg-foreground/60" />
              <p className="text-[12px] uppercase tracking-[0.12em] text-foreground/50">{p.teaching.label}</p>
              <p className="font-playfair text-[17px] leading-snug text-foreground">{p.teaching.god.title}</p>
              <p className="mt-0.5 text-[13px] text-foreground/60">{p.teaching.stops.map(s => s.title).join(' · ')}</p>
            </li>
          ))}
        </ol>

        {yours.length > 0 && (
          <div className="mt-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/50">What you wrote along the way</p>
            <ul className="mt-2 flex flex-col gap-3">
              {yours.map((y, i) => (
                <li key={i} className="border-l-2 border-foreground/20 pl-3">
                  {y.q && <p className="text-[12px] text-foreground/50">{y.q}</p>}
                  <p className="font-scripture text-[15px] leading-relaxed text-foreground/85">{y.a}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-4">
          <p className={LABEL}>Recap activities · skip any of them</p>
          <Activity tag="Sum it up" skipped={skipped('sum')} onSkip={() => skip('sum')}>
            <p className="text-[15px] leading-relaxed text-foreground/90">In one or two sentences: what does {name} show you about God?</p>
            <SavedArea initial={session.answers.sum ?? ''} placeholder="God is…" onSave={v => save('sum', v)} />
          </Activity>
          {parts.map((p, i) =>
            p.teaching.debrief.remember[0] ? (
              <Activity key={p.teaching.id} tag={`Remember · ${p.teaching.label}`} skipped={skipped(`remember-${i}`)} onSkip={() => skip(`remember-${i}`)}>
                <p className="text-[15px] leading-relaxed text-foreground/90">{p.teaching.debrief.remember[0].prompt}</p>
                <Reveal answer={p.teaching.debrief.remember[0].answer} />
                <SavedArea initial={session.answers[`remember-${i}`] ?? ''} placeholder="In your own words…" onSave={v => save(`remember-${i}`, v)} />
              </Activity>
            ) : null
          )}
          <Activity tag="Carry it with you" skipped={skipped('carry')} onSkip={() => skip('carry')}>
            <p className="text-[15px] leading-relaxed text-foreground/90">Which verse from {name} do you want to carry into this week, and why?</p>
            <SavedArea initial={session.answers.carry ?? ''} placeholder="Verse, and why…" onSave={v => save('carry', v)} />
          </Activity>
          <Activity tag="Respond" skipped={skipped('respond')} onSkip={() => skip('respond')}>
            <p className="text-[15px] leading-relaxed text-foreground/90">Respond to God for what He showed you in {name}.</p>
            <SavedArea initial={session.answers.respond ?? ''} placeholder="A prayer, in your own words…" onSave={v => save('respond', v)} />
          </Activity>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-foreground/[0.08] px-4 py-3">
        <button type="button" onClick={onBack} className="flex h-9 items-center gap-1 rounded-full px-3 text-[13px] text-foreground/60 hover:text-foreground">
          <ArrowLeft className="size-4" /> Back
        </button>
        {done ? (
          <button type="button" onClick={() => onOpenJournal(id)} className="flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-[13px] font-medium text-background">
            <NotebookPen className="size-4" /> Open your journal page
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              const s = finishDebrief(id);
              if (s) setSession(s);
            }}
            className="flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-[13px] font-medium text-background"
          >
            <Check className="size-4" /> Finish recap
          </button>
        )}
      </div>
    </div>
  );
}
