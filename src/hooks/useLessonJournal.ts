import { useState, useEffect, useRef, useCallback } from 'react';
import { getJournalEntry, saveJournalEntry, getJournalUpdatedAt } from '@/lib/journalStorage';

const DEBOUNCE_MS = 500;

export function useLessonJournal(lessonId: string) {
  const [text, setTextState] = useState(() => getJournalEntry(lessonId));
  const [lastSaved, setLastSaved] = useState<string | null>(() => getJournalUpdatedAt(lessonId));
  const [isSaving, setIsSaving] = useState(false);
  /** The browser couldn't keep the last save (the words stay on screen) */
  const [saveFailed, setSaveFailed] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<{ lessonId: string; text: string } | null>(null);

  const flush = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    if (pendingRef.current) saveJournalEntry(pendingRef.current.lessonId, pendingRef.current.text);
    pendingRef.current = null;
  }, []);

  // Another lesson: save what was waiting, then load its notes
  useEffect(() => {
    flush();
    setTextState(getJournalEntry(lessonId));
    setLastSaved(getJournalUpdatedAt(lessonId));
    setIsSaving(false);
    setSaveFailed(false);
  }, [lessonId, flush]);

  const setText = useCallback(
    (newText: string) => {
      setTextState(newText);
      setIsSaving(true);
      pendingRef.current = { lessonId, text: newText };

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        pendingRef.current = null;
        const ok = saveJournalEntry(lessonId, newText);
        if (ok) setLastSaved(new Date().toISOString());
        setSaveFailed(!ok);
        setIsSaving(false);
      }, DEBOUNCE_MS);
    },
    [lessonId],
  );

  // Leaving: nothing typed is lost to the wait
  useEffect(() => flush, [flush]);

  return { text, setText, lastSaved, isSaving, saveFailed };
}
