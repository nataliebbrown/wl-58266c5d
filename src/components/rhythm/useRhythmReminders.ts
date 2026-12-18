// ============ Gentle reminders at their rhythm's times ============
//
// If they asked for reminders on the clock, then while the app is open: when a practice's time comes
// and it isn't done yet, a quiet note (a browser notification if the tab is in the background and
// they allowed it). A reminder that comes due while the tab is hidden without notifications is held
// and shown when they come back. Once per practice per day. With the app closed it needs push (not yet).
// Mounted once at the app's root (src/App.tsx), so it runs on every page, full-screen ones too.
// "Begin" opens Home and starts that practice there (HomeRhythm reads `startPractice`).

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getPractice, isPracticeDone, type Practice } from '@/lib/today/practices';
import { TASTES } from '@/lib/today/rhythmStart';
import { dueNow, formatTime, getTimes, markReminded, remindersOn, timeOf } from '@/lib/today/rhythmTimes';

/** What a reminder says: natural words for each practice, its own name otherwise */
const TIME_TO: Record<string, string> = {
  scripture: 'Time to read Scripture',
  pray: 'Time to pray',
  meditate: 'Time for Scripture meditation',
  study: 'Time to study',
  gratitude: 'Time for gratitude',
  examen: 'Time for the Evening Examen',
  fast: 'Time to fast',
  rest: 'Time to rest',
  share: 'Time to share your faith',
  serve: 'Time to love your neighbor',
  memory: 'Time for your memory verses',
  'whatever-true': 'Time for “Whatever is true”',
  'wind-down': 'Time for your evening wind-down',
  'gratitude-body': 'Time to thank God for your body',
  'prayer-walk': 'Time for a prayer walk',
  'digital-sabbath': 'Time for a Digital Sabbath',
  'money-moment': 'Time for a money moment with God',
  'relational-examen': 'Time for a relational examen',
  'after-sunday': 'Time to look back on Sunday',
};
export const reminderTitle = (p: Practice): string => TIME_TO[p.id] ?? `Time for ${p.name}`;

/** Runs the reminders; render once, inside the router */
export function RhythmReminders() {
  useRhythmReminders();
  return null;
}

/** How long a held reminder still makes sense when they come back to the tab */
const HOLD_FOR_MS = 2 * 60 * 60 * 1000;

export function useRhythmReminders() {
  const navigate = useNavigate();
  useEffect(() => {
    // Reminders that came due while the tab was in the background (and a notification couldn't be
    // shown): held, and shown when they come back, if it's still worth saying
    const held = new Map<string, number>();
    const show = (id: string) => {
      const p = getPractice(id);
      if (!p) return;
      const times = getTimes();
      const title = reminderTitle(p);
      const body = `It’s ${formatTime(timeOf(id, times))}. ${TASTES[id]?.line ?? p.description}`;
      // Fast, Rest, Share are marked done on Home; the others start there
      const open = () => navigate('/dashboard', p.kind === 'check' ? undefined : { state: { startPractice: id } });
      if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
        const n = new Notification(title, { body, icon: '/favicon.svg', tag: `rhythm-${id}` });
        n.onclick = () => {
          window.focus();
          open();
        };
      } else {
        toast(title, { description: body, action: { label: p.kind === 'check' ? 'Open' : 'Begin', onClick: open }, duration: 12000 });
      }
    };
    const canNotify = () => 'Notification' in window && Notification.permission === 'granted';
    const check = () => {
      if (!remindersOn()) return;
      for (const id of dueNow(new Date(), undefined, getTimes())) {
        markReminded(id);
        if (document.hidden && !canNotify()) held.set(id, Date.now());
        else show(id);
      }
    };
    const back = () => {
      if (document.hidden || !held.size) return;
      for (const [id, at] of held) {
        const p = getPractice(id);
        // Only if it's still recent and not done yet
        if (p && Date.now() - at < HOLD_FOR_MS && !isPracticeDone(p)) show(id);
      }
      held.clear();
    };
    check();
    const t = window.setInterval(check, 30_000);
    document.addEventListener('visibilitychange', back);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', back);
    };
  }, [navigate]);
}
