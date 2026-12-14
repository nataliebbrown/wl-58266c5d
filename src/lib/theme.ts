// ============ Light / dark mode ============
//
// Applies to every page except Home, which is always its own photography.
// Dark is the default. The choice is remembered on this device.

import { useEffect, useState } from 'react';

export type Theme = 'dark' | 'light';

const KEY = 'wl-theme';
const EVENT = 'wl-theme-change';

export function getTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** The current theme, kept in sync across the app */
export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, set] = useState<Theme>(getTheme);
  useEffect(() => {
    const sync = () => set(getTheme());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return [theme, setTheme];
}
