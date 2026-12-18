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
