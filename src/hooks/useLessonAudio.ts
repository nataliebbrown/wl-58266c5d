// ============ A lesson's podcast, in Sophia's voice ============
//
// The lesson is read in parts (src/lib/curriculum/lessonPodcast.ts). Nothing is recorded until play
// is pressed: then the part being played is fetched (recorded once on the server, the first time
// anyone plays it, and saved for everyone), and the next part is readied while this one plays.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Lesson } from '@/types/curriculum';
import { podcastParts } from '@/lib/curriculum/lessonPodcast';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-voice`;
/** Sophia's teaching pace (words a minute), for the times shown before a part is recorded */
const WPM = 160;

const recordings = new Map<string, Promise<string>>();
/** A part's recording (made on the server the first time anyone plays it) */
function partUrl(lessonId: string, part: number): Promise<string> {
  const key = `${lessonId}:${part}`;
  let p = recordings.get(key);
  if (!p) {
    p = fetch(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
      body: JSON.stringify({ lesson: lessonId, part }),
    }).then(async res => {
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.url) throw new Error(body.error ?? 'Couldn’t load this part of the lesson.');
      return body.url as string;
    });
    p.catch(() => recordings.delete(key));
    recordings.set(key, p);
  }
  return p;
}

export type AudioStatus = 'idle' | 'loading' | 'playing' | 'paused';

export function useLessonAudio(lessonId: string, lesson: Pick<Lesson, 'title' | 'description' | 'teachingContent' | 'reflectionQuestions'>, pathTitle: string) {
  const parts = useMemo(() => podcastParts(lesson, pathTitle), [lesson, pathTitle]);
  const [durations, setDurations] = useState<number[]>(() => parts.map(t => (t.split(/\s+/).length / WPM) * 60));
  useEffect(() => setDurations(parts.map(t => (t.split(/\s+/).length / WPM) * 60)), [parts]);

  const [status, setStatus] = useState<AudioStatus>('idle');
  const [part, setPart] = useState(0);
  const [at, setAt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const partRef = useRef(0);
  const statusRef = useRef<AudioStatus>('idle');
  // Each start gets a number, so a slow recording that arrives late doesn't play over a newer choice
  const runRef = useRef(0);

  const setBoth = (s: AudioStatus) => {
    statusRef.current = s;
    setStatus(s);
  };
  const before = (i: number) => durations.slice(0, i).reduce((a, b) => a + b, 0);
  const totalSeconds = Math.round(durations.reduce((a, b) => a + b, 0));
  const elapsedSeconds = Math.round(before(part) + at);
  const progress = totalSeconds ? Math.min(1, elapsedSeconds / totalSeconds) : 0;

  const halt = () => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.ontimeupdate = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
  };

  const start = useCallback(
    async (i: number, offset = 0) => {
      const run = ++runRef.current;
      halt();
      partRef.current = i;
      setPart(i);
      setAt(offset);
      setError(null);
      setBoth('loading');
      try {
        const url = await partUrl(lessonId, i);
        if (run !== runRef.current) return;
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onloadedmetadata = () => {
          if (Number.isFinite(audio.duration)) setDurations(d => d.map((x, k) => (k === i ? audio.duration : x)));
          if (offset) audio.currentTime = Math.min(offset, audio.duration - 0.5);
        };
        audio.ontimeupdate = () => setAt(audio.currentTime);
        audio.onended = () => {
          if (run !== runRef.current) return;
          if (i + 1 < parts.length) start(i + 1);
          else {
            halt();
            partRef.current = 0;
            setPart(0);
            setAt(0);
            setBoth('idle');
          }
        };
        await audio.play();
        if (run !== runRef.current) return;
        setBoth('playing');
        // Ready the next part while this one plays (so there's no wait between parts)
        if (i + 1 < parts.length) partUrl(lessonId, i + 1).catch(() => {});
      } catch (e) {
        if (run !== runRef.current) return;
        setError(e instanceof Error ? e.message : 'Couldn’t play this lesson.');
        setBoth('paused');
      }
    },
    [lessonId, parts.length],
  );

  const play = useCallback(() => {
    if (statusRef.current === 'paused' && audioRef.current) {
      audioRef.current.play();
      setBoth('playing');
      return;
    }
    start(partRef.current, at);
  }, [start, at]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
    if (statusRef.current === 'loading') runRef.current++;
    setBoth('paused');
  }, []);

  const toggle = useCallback(() => (statusRef.current === 'playing' || statusRef.current === 'loading' ? pause() : play()), [play, pause]);

  const stop = useCallback(() => {
    runRef.current++;
    halt();
    partRef.current = 0;
    setPart(0);
    setAt(0);
    setError(null);
    setBoth('idle');
  }, []);

  /** Move to a part (playing it if the player is playing) */
  const goTo = useCallback(
    (i: number, offset = 0) => {
      if (statusRef.current === 'playing' || statusRef.current === 'loading') return start(i, offset);
      runRef.current++;
      halt();
      partRef.current = i;
      setPart(i);
      setAt(offset);
      setBoth(statusRef.current === 'idle' ? 'idle' : 'paused');
    },
    [start],
  );

  const skipForward = useCallback(() => goTo(Math.min(partRef.current + 1, parts.length - 1)), [goTo, parts.length]);
  const skipBack = useCallback(() => {
    // Back to the start of this part, or the one before if it's only just begun
    const a = audioRef.current?.currentTime ?? 0;
    goTo(a > 3 ? partRef.current : Math.max(partRef.current - 1, 0));
  }, [goTo]);

  const seekTo = useCallback(
    (p: number) => {
      const target = p * durations.reduce((a, b) => a + b, 0);
      let i = 0;
      while (i < durations.length - 1 && target > before(i + 1)) i++;
      const offset = Math.max(0, target - before(i));
      if (i === partRef.current && audioRef.current) {
        audioRef.current.currentTime = offset;
        setAt(offset);
      } else goTo(i, offset);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [durations, goTo],
  );

  // Stop when the lesson changes or the player goes away
  useEffect(() => () => {
    runRef.current++;
    halt();
  }, [lessonId]);

  return { status, error, part, partCount: parts.length, progress, elapsedSeconds, totalSeconds, play, pause, toggle, stop, skipForward, skipBack, seekTo };
}
