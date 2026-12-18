// ============ Wholelicity as an installed app ============
//
// The app can be installed from the browser: Chrome and Edge offer "Install", Safari on a Mac
// offers File > Add to Dock (macOS Sonoma or later). It then opens in its own window with an icon
// in the Dock. This registers the service worker (public/sw.js), keeps Chrome's install prompt for
// the "Install Wholelicity" button in Settings, and knows whether they're already in the app.

import { useEffect, useState } from 'react';

interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(f => f());

/** Call once at startup: the install prompt fires early, before Settings is ever opened */
export function setUpInstall() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', e => {
    // Keep it for our own button instead of the browser's mini-bar
    e.preventDefault();
    deferred = e as InstallPrompt;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(err => console.warn('Service worker not registered:', err));
    });
  }
}

/** Running as the installed app (its own window), not in a browser tab */
export function isInstalledApp(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export type Browser = 'chromium' | 'safari' | 'firefox' | 'other';
export function browserKind(ua = navigator.userAgent): Browser {
  if (/firefox|fxios/i.test(ua)) return 'firefox';
  if (/chrome|chromium|crios|edg\//i.test(ua)) return 'chromium';
  if (/safari/i.test(ua)) return 'safari';
  return 'other';
}

export function useInstall() {
  const [, set] = useState(0);
  useEffect(() => {
    const on = () => set(n => n + 1);
    listeners.add(on);
    const mq = window.matchMedia?.('(display-mode: standalone)');
    mq?.addEventListener?.('change', on);
    return () => {
      listeners.delete(on);
      mq?.removeEventListener?.('change', on);
    };
  }, []);
  return {
    installed: isInstalledApp(),
    canPrompt: !!deferred,
    browser: browserKind(),
    /** Chrome / Edge: show the browser's install dialog */
    install: async () => {
      if (!deferred) return false;
      const d = deferred;
      deferred = null;
      await d.prompt();
      const { outcome } = await d.userChoice;
      notify();
      return outcome === 'accepted';
    },
  };
}
