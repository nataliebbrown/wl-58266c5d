// ============ Erase everything saved on this device, and start over ============
//
// Journal, practices, check-ins, highlights, notes, conversations, progress: everything the app
// keeps lives in this browser's storage, so all of it is cleared (Privacy promises this).

export function eraseEverything() {
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {
    /* storage unavailable */
  }
  // A full reload, so nothing kept in memory survives
  window.location.href = '/';
}

/** For testing only (never in the published app): Control+R erases everything and starts over from
 *  the intro. On a Mac, Command+R still reloads as usual. */
export function setUpTestingRestart() {
  if (!import.meta.env.DEV) return;
  window.addEventListener('keydown', e => {
    if (e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'r') {
      e.preventDefault();
      eraseEverything();
    }
  });
}
