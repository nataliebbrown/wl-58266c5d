// ============ May Sophia see what they're doing in the app? ============
//
// Asked once, the first time they talk with Sophia (AppAwareAsk); changeable in Settings.
// Until they answer, nothing from the app is sent with their messages. No imports, so any
// module that builds something for Sophia can check it.

const AWARE_KEY = 'wl-sophia-app-aware';
/** Fired when their answer changes, so an open card or Settings row can follow */
export const APP_AWARE_EVENT = 'sophia:app-aware';

/** Their answer: 'on', 'off', or null if they haven't been asked yet */
export function appAwareAnswer(): 'on' | 'off' | null {
  try {
    const v = localStorage.getItem(AWARE_KEY);
    return v === 'on' || v === 'off' ? v : null;
  } catch {
    return null;
  }
}

/** Whether Sophia may see what they're doing in the app (only once they've said yes) */
export const appAwareOn = (): boolean => appAwareAnswer() === 'on';

export function setAppAware(on: boolean) {
  try {
    localStorage.setItem(AWARE_KEY, on ? 'on' : 'off');
    window.dispatchEvent(new Event(APP_AWARE_EVENT));
  } catch {
    /* ignore */
  }
}
