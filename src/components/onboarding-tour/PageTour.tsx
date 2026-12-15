// ============ A short tour of whatever page they land on ============
//
// Sophia's teaching bubbles, on any page: each step spotlights one part (by CSS
// selector) with a short message beside it, or sits in the middle when it has
// no part to point at. Steps whose part isn't on screen are skipped.

import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { TOURS, clearTour, peekTour, type TourId, type TourStepDef } from '@/lib/tours';

const NoiseOrb = lazy(() => import('@/components/NoiseOrb'));

const BUBBLE_W = 340;
const PAD = 8;

type Rect = { top: number; left: number; width: number; height: number };

function find(selector: string | null): HTMLElement | null {
  if (!selector) return null;
  // The first match that's actually showing
  const all = Array.from(document.querySelectorAll<HTMLElement>(selector));
  return all.find(el => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }) ?? null;
}

function measure(el: HTMLElement | null): Rect | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 };
}

/** Beside the spotlight where it fits: right, left, below, above (else the middle) */
function bubbleSpot(rect: Rect | null, bubbleH: number): { left: number; top: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const m = 16;
  const center = { left: vw / 2 - BUBBLE_W / 2, top: vh / 2 - bubbleH / 2 };
  if (!rect) return center;
  const clampTop = (t: number) => Math.max(m, Math.min(t, vh - bubbleH - m));
  const clampLeft = (l: number) => Math.max(m, Math.min(l, vw - BUBBLE_W - m));
  if (vw - (rect.left + rect.width) > BUBBLE_W + m * 2) return { left: rect.left + rect.width + m, top: clampTop(rect.top) };
  if (rect.left > BUBBLE_W + m * 2) return { left: rect.left - BUBBLE_W - m, top: clampTop(rect.top) };
  if (vh - (rect.top + rect.height) > bubbleH + m * 2) return { left: clampLeft(rect.left), top: rect.top + rect.height + m };
  if (rect.top > bubbleH + m * 2) return { left: clampLeft(rect.left), top: rect.top - bubbleH - m };
  // Too big to sit beside (e.g. the whole reading column): inside it, near the top
  return { left: clampLeft(rect.left + 24), top: clampTop(Math.max(rect.top, 0) + 24) };
}

export function PageTour({ steps, onDone }: { steps: TourStepDef[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [bubbleH, setBubbleH] = useState(200);
  const [bubbleEl, setBubbleEl] = useState<HTMLDivElement | null>(null);
  const step = steps[i];
  const last = i === steps.length - 1;

  // Find this step's part (waiting a moment for the page to finish loading); skip it if it never shows
  useEffect(() => {
    if (!step) return;
    let tries = 0;
    let timer = 0;
    const look = () => {
      const el = find(step.target);
      if (step.target && !el) {
        if (tries++ < 12) timer = window.setTimeout(look, 150);
        else if (last) onDone();
        else setI(n => n + 1);
        return;
      }
      if (el) {
        // Only bring it into view when it's mostly off screen (a tall part already showing stays put,
        // so the page underneath doesn't shift)
        const r = el.getBoundingClientRect();
        if (r.top > window.innerHeight - 120 || r.bottom < 120) el.scrollIntoView({ block: 'nearest' });
      }
      setRect(measure(el));
    };
    look();
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  // Follow the part as the page settles or resizes
  useEffect(() => {
    if (!step?.target) return;
    const id = window.setInterval(() => setRect(measure(find(step.target))), 300);
    return () => window.clearInterval(id);
  }, [step?.target]);

  useLayoutEffect(() => {
    if (bubbleEl) setBubbleH(bubbleEl.offsetHeight);
  }, [bubbleEl, i]);

  // Keep the page still while touring
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  if (!step) return null;
  const spot = bubbleSpot(step.target ? rect : null, bubbleH);

  return createPortal(
    <div className="fixed inset-0 z-[80] font-sans" role="dialog" aria-modal="true" aria-label="Tour">
      {/* The page dims, except the part being shown */}
      {step.target && rect ? (
        <div
          className="pointer-events-none fixed rounded-[18px] transition-all duration-300 ease-out"
          style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height, boxShadow: '0 0 0 9999px rgba(6,6,8,0.6), 0 0 0 2px rgba(255,255,255,0.55)' }}
        />
      ) : (
        <div className="pointer-events-none fixed inset-0" style={{ background: 'rgba(6,6,8,0.6)' }} />
      )}
      {/* Clicks wait until the tour is done */}
      <div className="fixed inset-0" />

      <div
        ref={setBubbleEl}
        className="fixed flex items-start gap-3 rounded-2xl border border-white/15 px-5 py-4 text-white shadow-2xl transition-[top,left] duration-300 ease-out"
        style={{ width: BUBBLE_W, left: spot.left, top: spot.top, background: 'rgba(22,22,26,0.92)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' }}
      >
        <div className="mt-0.5 shrink-0">
          <Suspense fallback={<div className="size-9 rounded-full bg-white/10" />}>
            <NoiseOrb size={36} preset="white" noiseIntensity={0.3} speed={0.6} />
          </Suspense>
        </div>
        <div className="min-w-0 flex-1">
          {step.title && <p className="mb-1 text-[15px] font-semibold">{step.title}</p>}
          <p key={i} className="text-[14px] leading-relaxed text-white/85 animate-in fade-in duration-300">
            {step.text}
          </p>
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-[12px] text-white/45">
              {i + 1} of {steps.length}
            </span>
            <div className="flex items-center gap-2">
              {!last && (
                <button type="button" onClick={onDone} className="px-1 text-[12px] text-white/55 hover:text-white">
                  Skip tour
                </button>
              )}
              {i > 0 && (
                <button type="button" onClick={() => setI(n => n - 1)} className="rounded-full border border-white/20 px-3 py-1 text-[12px] text-white/80 hover:bg-white/10">
                  Back
                </button>
              )}
              <button
                type="button"
                onClick={() => (last ? onDone() : setI(n => n + 1))}
                className="rounded-full bg-white px-4 py-1 text-[12px] font-medium text-black hover:opacity-90"
                autoFocus
              >
                {last ? 'Done' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

/** A page plays its tour when one was queued for it (after the page has had a moment to settle) */
export function usePageTour(accept: TourId[], delay = 900) {
  const [tour, setTour] = useState<TourId | null>(null);
  useEffect(() => {
    const t = peekTour(accept);
    if (!t) return;
    const timer = window.setTimeout(() => {
      clearTour();
      setTour(t);
    }, delay);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return tour ? <PageTour steps={TOURS[tour]} onDone={() => setTour(null)} /> : null;
}
