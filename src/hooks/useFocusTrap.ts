// ============ Keep keyboard focus inside a pop-up ============
//
// For the full-screen practices and the check-ins (our own dialogs, not Radix ones): on open, focus
// moves into the dialog; Tab and Shift+Tab go round its controls instead of wandering to the page
// behind; on close, focus goes back to whatever opened it. A Radix dialog opened on top (the crisis
// help) keeps its own trap, and an inner pop-up (the "Leave?" question) takes over while it's open.

import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE = 'a[href], button, input, select, textarea, iframe, audio[controls], video[controls], [tabindex], [contenteditable="true"]';

/** The controls Tab can reach inside `root`, in order */
function tabbables(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    el =>
      el.tabIndex >= 0 &&
      !(el as HTMLButtonElement).disabled &&
      !el.closest('[inert], [aria-hidden="true"]') &&
      el.getClientRects().length > 0 &&
      getComputedStyle(el).visibility !== 'hidden'
  );
}

/** The open traps, newest last: only the newest one handles Tab */
const stack: HTMLElement[] = [];

/** Focus is inside some other dialog (a Radix one on top): leave it be */
function inOtherDialog(node: HTMLElement, el: Element | null) {
  const dialog = el?.closest('[role="dialog"], [role="alertdialog"]');
  return !!dialog && !node.contains(dialog) && !dialog.contains(node);
}

/**
 * Hold keyboard focus inside `ref` while `active`. Focus starts on whatever inside already has it
 * (an autoFocus field), else an element marked `data-autofocus`, else the dialog itself (so a screen
 * reader announces it and the next Tab goes to its first control).
 */
export function useFocusTrap(ref: RefObject<HTMLElement>, active = true) {
  // Who had focus just before it opened (read while rendering, before any autoFocus inside runs)
  const opener = useRef<HTMLElement | null>(null);
  const wasActive = useRef(false);
  if (active && !wasActive.current && typeof document !== 'undefined') {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }
  wasActive.current = active;

  useEffect(() => {
    const node = ref.current;
    if (!active || !node) return;
    const from = opener.current;
    stack.push(node);

    if (!node.contains(document.activeElement)) {
      const first = node.querySelector<HTMLElement>('[data-autofocus]');
      if (first) first.focus();
      else {
        if (!node.hasAttribute('tabindex')) node.tabIndex = -1;
        node.style.outline = 'none';
        node.focus({ preventScroll: true });
      }
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || e.defaultPrevented || stack[stack.length - 1] !== node) return;
      const current = document.activeElement;
      if (inOtherDialog(node, current)) return;
      const items = tabbables(node);
      if (!items.length) {
        e.preventDefault();
        node.focus({ preventScroll: true });
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const inside = !!current && node.contains(current);
      if (!inside || (e.shiftKey ? current === first || current === node : current === last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    // Focus that slips out (a click on the page behind, a control removed) comes back in
    const onFocusIn = (e: FocusEvent) => {
      if (stack[stack.length - 1] !== node) return;
      const t = e.target as Element | null;
      if (!t || node.contains(t) || inOtherDialog(node, t)) return;
      // Another of our pop-ups opening on top (pushed to the stack in a moment) is fine
      if (t.closest('[role="dialog"], [role="alertdialog"]')) return;
      (tabbables(node)[0] ?? node).focus({ preventScroll: true });
    };
    // Focus dropped to the page (a dialog on top closed and its button had gone): back into this one
    let tick = 0;
    const onFocusOut = (e: FocusEvent) => {
      if (e.relatedTarget) return;
      clearTimeout(tick);
      tick = window.setTimeout(() => {
        if (stack[stack.length - 1] !== node || !node.isConnected) return;
        if (document.activeElement && document.activeElement !== document.body) return;
        if (!node.hasAttribute('tabindex')) node.tabIndex = -1;
        node.style.outline = 'none';
        node.focus({ preventScroll: true });
      }, 50);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);

    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      clearTimeout(tick);
      const i = stack.lastIndexOf(node);
      if (i >= 0) stack.splice(i, 1);
      // Back to what opened it, unless focus has already gone somewhere on purpose
      const now = document.activeElement;
      const lost = !now || now === document.body || node.contains(now) || !now.isConnected;
      if (lost && from?.isConnected) from.focus({ preventScroll: true });
    };
  }, [active, ref]);
}
