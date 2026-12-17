// ============ Gentle reminders at their rhythm's times ============
//
// If they asked for reminders on the clock, then while the app is open: when a practice's time comes
// and it isn't done yet, a quiet note (a browser notification if the tab is in the background and
// they allowed it). Once per practice per day. Reminders with the app closed need push (not yet).

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getPractice } from '@/lib/today/practices';
import { TASTES } from '@/lib/today/rhythmStart';
import { dueNow, formatTime, getTimes, markReminded, remindersOn, timeOf } from '@/lib/today/rhythmTimes';

export function useRhythmReminders() {
  const navigate = useNavigate();
  useEffect(() => {
    const check = () => {
      if (!remindersOn()) return;
      const times = getTimes();
      for (const id of dueNow(new Date(), undefined, times)) {
        const p = getPractice(id);
        if (!p) continue;
        markReminded(id);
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
      }
    };
    check();
    const t = window.setInterval(check, 30_000);
    return () => window.clearInterval(t);
  }, [navigate]);
}
