// ============ Gentle reminders at their rhythm's times ============
//
// If they asked for reminders on the clock, then while the app is open: when a practice's time comes
// and it isn't done yet, a quiet note (a browser notification if the tab is in the background and
// they allowed it). A reminder that comes due while the tab is hidden without notifications is held
// and shown when they come back. Once per practice per day. With the app closed it needs push (not yet).

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getPractice, isPracticeDone } from '@/lib/today/practices';
import { TASTES } from '@/lib/today/rhythmStart';
import { dueNow, formatTime, getTimes, markReminded, remindersOn, timeOf } from '@/lib/today/rhythmTimes';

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
      const title = `It’s ${formatTime(timeOf(id, times))}: time for ${p.name.toLowerCase()}`;
      const body = TASTES[id]?.line ?? p.description;
      if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
        const n = new Notification(title, { body, icon: '/favicon.svg', tag: `rhythm-${id}` });
        n.onclick = () => {
          window.focus();
          navigate('/dashboard');
        };
      } else {
        toast(title, { description: body, action: { label: 'Begin', onClick: () => navigate('/dashboard') }, duration: 12000 });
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
