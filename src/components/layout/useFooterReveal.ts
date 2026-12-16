// ============ The footer, revealed without moving the page ============
//
// Scrolling down at the bottom of a pane (or anywhere that doesn't scroll) brings the
// footer in; the page area above it shrinks to make room, so nothing is covered and
// the pane being scrolled stays pinned to its bottom. Scrolling back up tucks it away.

import { useCallback, useEffect, useRef, useState } from 'react';

const atBottom = (el: Element) => el.scrollTop + el.clientHeight >= el.scrollHeight - 2;

/** The nearest ancestor (inside `root`) that actually scrolls vertically */
function scrollerOf(target: EventTarget | null, root: HTMLElement): HTMLElement | null {
  let el = target instanceof Element ? target : null;
  while (el && el !== root) {
    if (el instanceof HTMLElement && el.scrollHeight > el.clientHeight + 1) {
      const oy = getComputedStyle(el).overflowY;
      if (oy === 'auto' || oy === 'scroll') return el;
    }
    el = el.parentElement;
  }
  return null;
}

export function useFooterReveal(resetKey: string) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const shownRef = useRef(false);
  const lastTop = useRef(new WeakMap<Element, number>());

  const show = useCallback((pin: HTMLElement | null) => {
    if (shownRef.current) return;
    shownRef.current = true;
    setShown(true);
    // Keep the pane they were scrolling at its very bottom while the area shrinks
    if (pin) {
      const until = performance.now() + 400;
      const keep = () => {
        pin.scrollTop = pin.scrollHeight;
        if (performance.now() < until) requestAnimationFrame(keep);
      };
      requestAnimationFrame(keep);
    }
  }, []);
  const hide = useCallback(() => {
    if (!shownRef.current) return;
    shownRef.current = false;
    setShown(false);
  }, []);

  // A new page starts with the footer tucked away
  useEffect(() => hide(), [resetKey, hide]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onWheel = (e: WheelEvent) => {
      // Trackpads send many tiny steps: respond to any real movement
      if (Math.abs(e.deltaY) < 1) return;
      const sc = scrollerOf(e.target, root);
      if (e.deltaY > 0) {
        if (!sc || atBottom(sc)) show(sc);
      } else hide();
    };
    let touchY = 0;
    const onTouchStart = (e: TouchEvent) => (touchY = e.touches[0]?.clientY ?? 0);
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? 0;
      const dy = touchY - y;
      if (Math.abs(dy) < 12) return;
      touchY = y;
      const sc = scrollerOf(e.target, root);
      if (dy > 0) {
        if (!sc || atBottom(sc)) show(sc);
      } else hide();
    };
    // Keyboard or scrollbar scrolling: reaching a pane's bottom shows it, scrolling up hides it
    const onScroll = (e: Event) => {
      const el = e.target;
      if (!(el instanceof HTMLElement) || !root.contains(el)) return;
      const prev = lastTop.current.get(el) ?? el.scrollTop;
      lastTop.current.set(el, el.scrollTop);
      if (el.scrollTop < prev - 6) hide();
      else if (el.scrollTop > prev && atBottom(el)) show(el);
    };
    root.addEventListener('wheel', onWheel, { passive: true });
    root.addEventListener('touchstart', onTouchStart, { passive: true });
    root.addEventListener('touchmove', onTouchMove, { passive: true });
    root.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('touchstart', onTouchStart);
      root.removeEventListener('touchmove', onTouchMove);
      root.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [show, hide]);

  return { rootRef, shown };
}
