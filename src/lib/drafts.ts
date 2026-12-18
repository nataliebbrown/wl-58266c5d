// ============ Previewing drafts ============
//
// Hand-written spiritual content stays hidden until it's reviewed. Add ?drafts=1 to any address
// once to preview drafts on this browser (?drafts=0 turns it off). Review lists live in docs/.

const KEY = 'wl-preview-drafts';

/** Read ?drafts=1 / ?drafts=0 from the address, at startup */
export function readDraftsParam() {
  try {
    const v = new URLSearchParams(window.location.search).get('drafts');
    if (v === '1') localStorage.setItem(KEY, '1');
    if (v === '0') localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
}

export function previewingDrafts(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
