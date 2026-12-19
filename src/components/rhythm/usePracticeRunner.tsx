// ============ Running a practice from the rhythm clock ============

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GuidedPracticePlayer } from '@/components/today/GuidedPracticePlayer';
import { getGuidedPractice, type GuidedPractice } from '@/lib/today/guided';
import { checkIn, type Practice } from '@/lib/today/practices';
import { practiceRoute } from '@/lib/today/practiceContent';
import { MemoryPlayer } from '@/components/wholeness/MemoryPlayer';
import { ThoughtCaptivePlayer } from '@/components/wholeness/ThoughtCaptivePlayer';
import { WalkPlayer } from '@/components/wholeness/WalkPlayer';
import { dueVerses } from '@/lib/wholeness/memory';

/**
 * Begin a practice: guided ones open their full players; Scripture meditation and a study open
 * their own pages, just as from Home (practiceRoute); a promise for today is checked in. onDone(id) fires when it's done; render `players`.
 */
export function usePracticeRunner(onDone: (id: string) => void) {
  const navigate = useNavigate();
  const [guided, setGuided] = useState<GuidedPractice | null>(null);
  /** Practices with their own players */
  const [custom, setCustom] = useState<'memory' | 'thought-captive' | 'prayer-walk' | null>(null);
  const begin = (p: Practice) => {
    if (p.kind === 'guided') return setGuided(getGuidedPractice(p.id) ?? null);
    // Memory verses: practice what's due, or choose verses first
    if (p.id === 'memory') return dueVerses().length ? setCustom('memory') : navigate('/practices/memory');
    if (p.id === 'thought-captive' || p.id === 'prayer-walk') return setCustom(p.id);
    // Meditation and a study have their own pages (the clock queues Home's tour itself, when it's the first time)
    const route = practiceRoute(p.id);
    if (route) return navigate(route.path, route.state ? { state: route.state } : undefined);
    if (p.kind === 'check') {
      checkIn(p);
      return onDone(p.id);
    }
  };
  const players = (
    <>
      {guided && (
        <GuidedPracticePlayer
          practice={guided}
          onClose={done => {
            const id = guided.id;
            setGuided(null);
            if (done) onDone(id);
          }}
        />
      )}
      {custom === 'memory' && <MemoryPlayer onClose={done => (setCustom(null), done && onDone('memory'))} />}
      {custom === 'thought-captive' && <ThoughtCaptivePlayer onClose={done => (setCustom(null), done && onDone('thought-captive'))} />}
      {custom === 'prayer-walk' && <WalkPlayer onClose={done => (setCustom(null), done && onDone('prayer-walk'))} />}
    </>
  );
  return { begin, players };
}

