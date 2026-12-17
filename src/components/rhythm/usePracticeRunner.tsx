// ============ Running a practice from the rhythm clock ============

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { GuidedPracticePlayer } from '@/components/today/GuidedPracticePlayer';
import { BreathPlayer } from '@/components/meditation/BreathPlayer';
import type { MeditationTarget } from '@/lib/meditation/storage';
import { getGuidedPractice, type GuidedPractice } from '@/lib/today/guided';
import { checkIn, getPractice, isPracticeDone, type Practice } from '@/lib/today/practices';
import { breathTarget } from '@/lib/today/practiceContent';
import { queueRhythmTour } from '@/lib/today/rhythmStart';

/**
 * Begin a practice: guided ones and breathing open their full players, a study goes to the Bible,
 * a promise for today is checked in. onDone(id) fires when it's done; render `players`.
 */
export function usePracticeRunner(onDone: (id: string) => void) {
  const navigate = useNavigate();
  const [guided, setGuided] = useState<GuidedPractice | null>(null);
  const [breath, setBreath] = useState<MeditationTarget | null>(null);
  const begin = (p: Practice) => {
    if (p.kind === 'guided') return setGuided(getGuidedPractice(p.id) ?? null);
    if (p.id === 'meditate') return setBreath(breathTarget());
    if (p.id === 'study') {
      // A study happens beside the Bible; Home's tour waits for them
      queueRhythmTour(null);
      return navigate('/bible', { state: { guided: {} } });
    }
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
      <AnimatePresence>
        {breath && (
          <BreathPlayer
            target={breath}
            onClose={() => {
              setBreath(null);
              const p = getPractice('meditate');
              if (p && isPracticeDone(p)) onDone('meditate');
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
  return { begin, players };
}

