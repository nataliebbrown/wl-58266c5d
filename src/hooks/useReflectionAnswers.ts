import { useState, useEffect, useRef, useCallback } from 'react';
import { getReflectionAnswers, saveReflectionAnswer } from '@/lib/journalStorage';

const DEBOUNCE_MS = 600;

/**
 * Manages reflection answers for a lesson with debounced auto-save.
 * Answers are kept on their own (the Journal tab shows them above the lesson's
 * notes); they are never written into the notes, so neither overwrites the other.
 */
export function useReflectionAnswers(lessonId: string, _questions?: string[]) {
  const [answers, setAnswers] = useState<Record<number, string>>(() =>
    getReflectionAnswers(lessonId)
  );
  const [savingIndex, setSavingIndex] = useState<number | null>(null);
  /** Questions whose answer the browser couldn't keep (the words stay on screen) */
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const timersRef = useRef<Record<number, ReturnType<typeof setTimeout>>>({});
  const pendingRef = useRef<Record<number, string>>({});
  const lessonRef = useRef(lessonId);

  const flush = useCallback(() => {
    for (const [i, t] of Object.entries(timersRef.current)) {
      clearTimeout(t);
      const text = pendingRef.current[Number(i)];
      if (text !== undefined) saveReflectionAnswer(lessonRef.current, Number(i), text);
    }
    timersRef.current = {};
    pendingRef.current = {};
  }, []);

  // Another lesson: save what was waiting, then load its answers
  useEffect(() => {
    if (lessonRef.current !== lessonId) flush();
    lessonRef.current = lessonId;
    setAnswers(getReflectionAnswers(lessonId));
    setSavingIndex(null);
    setFailed({});
  }, [lessonId, flush]);

  const setAnswer = useCallback(
    (questionIndex: number, text: string) => {
      setAnswers(prev => ({ ...prev, [questionIndex]: text }));
      setSavingIndex(questionIndex);
      pendingRef.current[questionIndex] = text;

      if (timersRef.current[questionIndex]) {
        clearTimeout(timersRef.current[questionIndex]);
      }

      timersRef.current[questionIndex] = setTimeout(() => {
        const ok = saveReflectionAnswer(lessonId, questionIndex, text);
        setFailed(prev => ({ ...prev, [questionIndex]: !ok }));
        setSavingIndex(current => (current === questionIndex ? null : current));
        delete timersRef.current[questionIndex];
        delete pendingRef.current[questionIndex];
      }, DEBOUNCE_MS);
    },
    [lessonId]
  );

  // Leaving: nothing typed is lost to the wait
  useEffect(() => flush, [flush]);

  return { answers, setAnswer, savingIndex, failed };
}
