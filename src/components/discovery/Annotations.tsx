// ============ Annotations drawn on the Bible reader ============
//
// A first discovery opens on the real reader: the passage stays clear while the
// verses around it fade and blur, its phrases are circled, underlined and
// highlighted, and lines run out to margin notes. Above the passage sits a
// "For context" card; after it, the thread through Scripture and ways deeper.

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Info, Sparkles, X } from 'lucide-react';
import { TooltipPortal } from '@radix-ui/react-tooltip';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { getQuizData } from '@/lib/onboardingState';
import { markVisited } from '@/lib/home/beginner';
import { wantsTeaching, type CitedRef, type Discovery, type MarkStyle, type PassageMark } from '@/lib/home/discoveries';
import type { BibleReference } from '@/lib/bibleApi';
import { ThreadIcon } from './ThreadIcon';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

/** Ink for the drawings: a warm study-Bible ochre */
/** Ink for the drawings: the accent blue (set per theme in moduleVars) */
export const INK = 'rgb(var(--wl-ink, 217 174 122))';
export const INK_SOFT = 'rgb(var(--wl-ink, 217 174 122) / 0.26)';

/** Margin notes: width, gap from the reading column, space between notes */
const NOTE_W = 200;
const NOTE_GAP = 24;
const NOTE_SPACE = 12;
/** Space between the passage and the panels above and below it */
const PANEL_GAP = 32;
/** The panels float over the blurred verses */
const PANEL_STYLE: React.CSSProperties = {
  background: 'hsl(var(--background) / 0.88)',
  backdropFilter: 'blur(18px)',
  WebkitBackdropFilter: 'blur(18px)',
  borderColor: 'hsl(var(--foreground) / 0.09)',
};

/** What the reader needs to draw a discovery on top of a chapter */
export interface ReaderAnnotation {
  discovery: Discovery;
  /** Show the heading and "For context" in the reader (when they aren't over the left pane) */
  introInReader: boolean;
  /** Open a cited passage (leaves the discovery, with a way back) */
  onGoTo: (ref: BibleReference) => void;
  onAskSophia: (prompt: string) => void;
  /** Clear the drawings and read normally */
  onExit: () => void;
  /** "Keep going" to the verses that follow */
  next?: { label: string; go: () => void } | null;
  /** Go deeper with Sophia: Behind the Text on this passage */
  onGoDeeper?: () => void;
  /** Lay every note out, open, over the blurred verses around the passage (when there's no margin for them) */
  notesExpanded?: boolean;
}

export type MarkId = string;
export const markId = (verse: number, i: number): MarkId => `${verse}-${i}`;

/** The verses that stay clear (context verses fade with the rest) */
export function focusRange(d: Discovery): { start: number; end: number } {
  const ns = d.walkthrough.verses.filter(v => !v.context).map(v => v.n);
  return { start: Math.min(...ns), end: Math.max(...ns) };
}

export function marksFor(d: Discovery, verse: number): PassageMark[] {
  return d.walkthrough.verses.find(v => v.n === verse)?.marks ?? [];
}

/** Split a verse into plain text and marked phrases (each phrase's first occurrence, no overlaps) */
function segments(text: string, marks: PassageMark[]) {
  const found = marks
    .map((m, i) => ({ m, i, at: text.indexOf(m.phrase) }))
    .filter(x => x.at >= 0)
    .sort((a, b) => a.at - b.at);
  const out: { text: string; mark?: { m: PassageMark; i: number } }[] = [];
  let pos = 0;
  for (const f of found) {
    if (f.at < pos) continue;
    if (f.at > pos) out.push({ text: text.slice(pos, f.at) });
    out.push({ text: f.m.phrase, mark: { m: f.m, i: f.i } });
    pos = f.at + f.m.phrase.length;
  }
  if (pos < text.length) out.push({ text: text.slice(pos) });
  return out;
}

/** A verse's words with its phrases marked (the drawings themselves are in the overlay) */
export function MarkedText({ verse, text, marks, active, onToggle }: { verse: number; text: string; marks: PassageMark[]; active: MarkId | null; onToggle: (id: MarkId) => void }) {
  return (
    <>
      {segments(text, marks).map((seg, k) => {
        if (!seg.mark) return <Fragment key={k}>{seg.text}</Fragment>;
        const id = markId(verse, seg.mark.i);
        const on = active === id;
        const style = seg.mark.m.style;
        return (
          <span
            key={k}
            role="button"
            tabIndex={0}
            data-mark={id}
            data-style={style}
            onClick={e => {
              e.stopPropagation(); // a mark opens its note, not the verse menu
              onToggle(id);
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                onToggle(id);
              }
            }}
            aria-label={`${seg.mark.m.phrase}: ${seg.mark.m.note.title}`}
            className="cursor-pointer rounded-[2px] outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE7A]/60"
            style={{
              backgroundImage: style === 'highlight' || on ? `linear-gradient(transparent ${on ? 8 : 52}%, ${INK_SOFT} ${on ? 8 : 52}%)` : undefined,
              // Sized so the overlay can sweep a highlight in, like the pen drawing the other marks
              backgroundRepeat: 'no-repeat',
              backgroundSize: '100% 100%',
              color: on ? 'hsl(var(--foreground))' : undefined,
              transition: 'background-image .3s, color .3s',
            }}
          >
            {seg.text}
          </span>
        );
      })}
    </>
  );
}

// ---- Drawing ----

const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** A loose, hand-drawn ellipse around a box */
function roughEllipse(x: number, y: number, w: number, h: number) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = w / 2 + 4;
  const ry = h / 2 + 5;
  const pts: string[] = [];
  // A little more than a full turn, drifting outward, so the ends overlap like a pen stroke
  for (let k = 0; k <= 30; k++) {
    const t = -Math.PI * 0.85 + (k / 30) * Math.PI * 2.12;
    const drift = 1 + 0.035 * (k / 30) + 0.015 * Math.sin(k * 1.7);
    pts.push(`${(cx + Math.cos(t) * rx * drift).toFixed(1)},${(cy + Math.sin(t) * ry * drift).toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
}

/** A slightly uneven line under a run of text */
function roughUnderline(x1: number, x2: number, y: number) {
  const mid = (x1 + x2) / 2;
  return `M${x1 - 2},${y + 1} Q${mid},${y + 4.5} ${x2 + 3},${y - 0.5}`;
}

interface Drawing {
  shapes: { d: string; id: MarkId }[];
  /** leader: dotted, through the text (in the gap between lines); d: solid, across the margin to the note */
  lines: { leader: string; d: string; id: MarkId; x0: number; y0: number; x2: number; y2: number }[];
}

/**
 * Floats a discovery on top of the reader without moving its text: the heading and
 * "For context" sit over the blurred verses above the passage, the thread and next
 * steps over the blurred verses below, and the notes in the empty margin beside the
 * column (or, on narrow screens, under a phrase when it's tapped). Marks and lines
 * are drawn in an overlay. Rendered inside the reader's (relative) text column.
 */
export function AnnotationOverlay({
  container,
  discovery,
  readerWidth,
  active,
  onToggle,
  onGoTo,
  layoutKey,
  intro,
  expanded = false,
}: {
  container: HTMLElement | null;
  discovery: Discovery;
  /** Width of the reading area around the column */
  readerWidth: number;
  active: MarkId | null;
  onToggle: (id: MarkId) => void;
  onGoTo: (ref: BibleReference) => void;
  /** Anything that changes the text layout (font size, loaded chapters) */
  layoutKey: string;
  /** Shown over the blurred verses above the passage; left out when it's over the left pane */
  intro?: React.ReactNode;
  /** No margin: lay the notes out open, above and below the passage, over the blurred verses */
  expanded?: boolean;
}) {
  const [drawing, setDrawing] = useState<Drawing>({ shapes: [], lines: [] });
  const [layout, setLayout] = useState<{
    tops: Record<MarkId, number>;
    /** Open notes around the passage: where each sits and how wide */
    boxes?: Record<MarkId, { left: number; width: number }>;
    introTop: number;
    float: { top: number; left: number } | null;
  } | null>(null);
  const [introEl, setIntroEl] = useState<HTMLDivElement | null>(null);
  // The pen draws each discovery (each Behind the Text stop) once, starting when its marks first appear;
  // after that, redraws (resize, text size, collapsing the notes) appear instantly
  const [settledFor, setSettledFor] = useState<string | null>(() => (prefersReducedMotion() ? discovery.id : null));
  const settled = settledFor === discovery.id || prefersReducedMotion();

  const colW = container?.clientWidth ?? 680;
  // Notes fit in the margin when there's room for them beside the column
  const side = readerWidth >= colW + 2 * (NOTE_W + NOTE_GAP);
  /** Notes laid out open around the passage (no margin for them) */
  const inline = expanded && !side;
  const panelW = Math.max(0, Math.min(readerWidth - 16, 680));
  const panelLeft = (colW - panelW) / 2;
  const focus = focusRange(discovery);
  const chapter = discovery.walkthrough.chapter;
  const notes = discovery.walkthrough.verses.flatMap(v => (v.marks ?? []).map((m, i) => ({ m, id: markId(v.n, i) })));

  const draw = useCallback(() => {
    if (!container) return;
    const box = container.getBoundingClientRect();
    const shapes: Drawing['shapes'] = [];
    const lines: Drawing['lines'] = [];
    const used: number[] = [];
    /** Lines already running down each margin (so another runs beside them, not on top) */
    const lanes = { left: 0, right: 0 };
    container.querySelectorAll<HTMLElement>('[data-mark]').forEach(el => {
      const id = el.dataset.mark!;
      const rects = Array.from(el.getClientRects()).filter(r => r.width > 1);
      if (!rects.length) return;
      // A circle only reads as one when the phrase sits on one line; a wrapped phrase is underlined
      const style = (el.dataset.style === 'circle' && rects.length > 1 ? 'underline' : el.dataset.style) as MarkStyle;
      const rel = rects.map(r => ({ x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height }));
      if (style === 'circle') rel.forEach(r => shapes.push({ id, d: roughEllipse(r.x, r.y + r.h * 0.08, r.w, r.h * 0.84) }));
      else if (style === 'underline') rel.forEach(r => shapes.push({ id, d: roughUnderline(r.x, r.x + r.w, r.y + r.h * 0.95) }));
      if (inline) {
        // Around the sides: from the phrase into the gap under (or over) its line of text, along that gap to the
        // nearer edge of the column, down (or up) the margin, then into the side of its card. No words are crossed.
        const note = container.querySelector<HTMLElement>(`[data-note="${id}"]`);
        if (!note) return;
        const n = note.getBoundingClientRect();
        const nl = n.left - box.left;
        const nr = n.right - box.left;
        const nt = n.top - box.top;
        const nb = n.bottom - box.top;
        const first = rel[0];
        const below = nt > first.y;
        // The card's side: left-hand cards are reached by the left margin, right-hand ones by the right
        const leftSide = nl + (nr - nl) / 2 < box.width / 2;
        const lane = leftSide ? lanes.left++ : lanes.right++;
        const edge = leftSide ? -10 - lane * 6 : box.width + 10 + lane * 6;
        // Leave from the part of the phrase nearest its card's side (a phrase can wrap across lines)
        const from = leftSide ? rel.reduce((a, b) => (b.x < a.x ? b : a)) : rel.reduce((a, b) => (b.x + b.w > a.x + a.w ? b : a));
        // Start just past the phrase, in the gap under (or over) its line, so the drawing itself stays clean
        let yGap = below ? from.y + from.h + 5 : from.y - 5;
        const x0 = leftSide ? from.x - 5 : from.x + from.w + 5;
        // The chapter's large first number sits in the left margin: go out above it instead of through it
        const cap = leftSide ? container.querySelector<HTMLElement>('.bible-drop-cap')?.getBoundingClientRect() : undefined;
        if (cap) {
          const c = { top: cap.top - box.top, bottom: cap.bottom - box.top, right: cap.right - box.left };
          if (yGap > c.top - 2 && yGap < c.bottom + 2 && from.x >= c.right - 8) yGap = Math.min(c.top, from.y) - 5;
        }
        while (used.some(u => Math.abs(u - yGap) < 4)) yGap += below ? 3 : -3;
        used.push(yGap);
        const y0 = yGap;
        const yCard = Math.min(nb - 16, Math.max(nt + 16, below ? nt + 22 : nb - 22));
        const xCard = leftSide ? nl - 1 : nr + 1;
        // A path through these turns, with soft corners
        const pts: [number, number][] = [[x0, y0], [edge, y0], [edge, yCard], [xCard, yCard]];
        const R = 7;
        let d = `M${pts[0][0]},${pts[0][1]}`;
        for (let i = 1; i < pts.length - 1; i++) {
          const [px, py] = pts[i - 1];
          const [cx, cy] = pts[i];
          const [qx, qy] = pts[i + 1];
          const r1 = Math.min(R, Math.hypot(cx - px, cy - py) / 2);
          const r2 = Math.min(R, Math.hypot(qx - cx, qy - cy) / 2);
          const ax = cx - Math.sign(cx - px) * r1;
          const ay = cy - Math.sign(cy - py) * r1;
          const bx = cx + Math.sign(qx - cx) * r2;
          const by = cy + Math.sign(qy - cy) * r2;
          d += ` L${ax},${ay} Q${cx},${cy} ${bx},${by}`;
        }
        d += ` L${pts[pts.length - 1][0]},${pts[pts.length - 1][1]}`;
        lines.push({ id, x0, y0, x2: xCard, y2: yCard, leader: '', d });
        return;
      }
      if (!side) return;
      const note = container.querySelector<HTMLElement>(`[data-note="${id}"]`);
      if (!note) return;
      const n = note.getBoundingClientRect();
      const last = rel[rel.length - 1];
      // Leave from the end of the phrase, just below its line, so the leader runs in the gap
      // between lines instead of underlining the words that follow
      const x0 = last.x + last.w + (style === 'circle' ? 8 : 3);
      let y0 = last.y + last.h + (style === 'circle' ? 5 : 4);
      while (used.some(u => Math.abs(u - y0) < 5)) y0 += 6;
      used.push(y0);
      const x1 = Math.max(x0 + 4, box.width + 6);
      const x2 = n.left - box.left - 6;
      const y2 = n.top - box.top + 20;
      const cx = (x1 + x2) / 2;
      lines.push({ id, x0, y0, x2, y2, leader: `M${x0},${y0} L${x1},${y0}`, d: `M${x1},${y0} C${cx},${y0} ${cx},${y2} ${x2},${y2}` });
    });
    setDrawing({ shapes, lines });
  }, [container, side, inline]);

  const place = useCallback(() => {
    if (!container || (intro && !introEl)) return;
    const ch = container.querySelector<HTMLElement>(`[data-chapter="${chapter}"]`);
    const start = ch?.querySelector<HTMLElement>(`[data-verse="${focus.start}"]`);
    const end = ch?.querySelector<HTMLElement>(`[data-verse="${focus.end}"]`);
    if (!ch || !start || !end) return;

    // Room above the passage for the intro panel. Only a passage that opens its chapter
    // (Psalm 23) needs extra space at the top of the reader; the text itself never moves.
    const padTop = parseFloat(container.style.paddingTop || '0') || 0;
    let box = container.getBoundingClientRect();
    const heading = ch.querySelector<HTMLElement>('[data-focus-heading]');
    const topOf = (el: Element | null | undefined) => (el ? el.getClientRects()[0]?.top ?? el.getBoundingClientRect().top : Infinity);
    let focusTop = Math.min(topOf(heading), topOf(start)) - box.top;
    const needTop = introEl ? Math.max(0, Math.ceil(introEl.offsetHeight + PANEL_GAP + 8 - (focusTop - padTop))) : 0;
    if (Math.abs(needTop - padTop) > 1) {
      container.style.paddingTop = needTop ? `${needTop}px` : '';
      box = container.getBoundingClientRect();
      focusTop = Math.min(topOf(heading), topOf(start)) - box.top;
    }
    const introTop = introEl ? focusTop - PANEL_GAP - introEl.offsetHeight : 0;

    // The passage's extent, for the notes and the panel after it
    const endRects = end.getClientRects();
    const focusBottom = (endRects[endRects.length - 1]?.bottom ?? end.getBoundingClientRect().bottom) - box.top;

    // Notes: one stack, in order, centered on the passage, so some sit above it and some below
    const tops: Record<MarkId, number> = {};
    const noteEls = Array.from(container.querySelectorAll<HTMLElement>('[data-note]'));
    const stackH = noteEls.reduce((h, n) => h + n.offsetHeight, 0) + NOTE_SPACE * Math.max(0, noteEls.length - 1);
    const passageTop = Math.min(topOf(start), topOf(heading)) - box.top;
    // ...but never above the top of the page (a passage at the start of a chapter)
    let y = Math.max(0, Math.round((passageTop + focusBottom) / 2 - stackH / 2));
    noteEls.forEach(note => {
      tops[note.dataset.note!] = y;
      y += note.offsetHeight + NOTE_SPACE;
    });
    let floor = noteEls.length ? y : -Infinity;
    let boxes: Record<MarkId, { left: number; width: number }> | undefined;
    let remeasure = false;
    if (inline && noteEls.length) {
      // Open notes over the blurred verses, each a card of its own width set to the side under (or over)
      // its phrase. Two in a spot sit side by side, a little staggered; a third goes to the other side.
      // Each line runs to its own card in the gap above (or below) the cards, so no card covers a line.
      boxes = {};
      const W = Math.floor(Math.min(250, (colW - NOTE_SPACE * 2) / 2));
      const markX = (id: string) => {
        const r = container.querySelector<HTMLElement>(`[data-mark="${id}"]`)?.getClientRects()[0];
        return r ? r.left - box.left + Math.min(r.width, 60) / 2 : 0;
      };
      const byX = (list: HTMLElement[]) => [...list].sort((a, b) => markX(a.dataset.note!) - markX(b.dataset.note!));
      // Notes go below the passage (above it, a note can land in verses scrolled out of view):
      // two to a row, side by side; any more in a second row at the far sides
      const above: HTMLElement[] = [];
      const below = [...noteEls];
      const heightOf = (list: HTMLElement[]) => (list.length ? Math.max(...list.map((n, i) => n.offsetHeight + i * 16)) : 0);
      // Above only with comfortable room (not crowding a chapter's title)

      const lay = (list: HTMLElement[], top: number, up: boolean) => {
        const sorted = byX(list);
        let right = -Infinity;
        // Room for a pair: if the second wouldn't fit after the first, slide the first left
        const firstMax = sorted.length > 1 ? colW - 2 * W - NOTE_SPACE : colW - W;
        sorted.forEach((n, i) => {
          const id = n.dataset.note!;
          // Under its phrase, kept inside the column and clear of the card before it
          let left = Math.max(0, Math.min(i === 0 ? firstMax : colW - W, markX(id) - 28 + (i % 2 ? 10 : -6)));
          if (left < right + NOTE_SPACE) left = Math.min(colW - W, right + NOTE_SPACE);
          const row = i > 1 ? 1 : 0;
          // A second-row note sits on the side nearest its phrase
          if (row) left = markX(id) > colW / 2 ? colW - W : 0;
          right = left + W;
          const stagger = i % 2 ? 16 : 0;
          const rowOffset = row ? Math.max(...sorted.slice(0, 2).map(x => x.offsetHeight)) + NOTE_SPACE + 16 : 0;
          tops[id] = up ? top - n.offsetHeight - stagger - rowOffset : top + stagger + rowOffset;
          boxes![id] = { left, width: W };
        });
      };
      lay(above, passageTop - 24, true);
      lay(below, focusBottom + 28, false);
      const bottoms = below.map(n => (tops[n.dataset.note!] ?? 0) + n.offsetHeight);
      if (bottoms.length) floor = Math.max(...bottoms) + NOTE_SPACE;
      // A note at a new width has a new height: measure again once it's drawn at that width
      remeasure = noteEls.some(n => Math.abs(n.offsetWidth - (boxes![n.dataset.note!]?.width ?? n.offsetWidth)) > 1);
    }

    // Room below for notes that run past the end of what's loaded
    const padBottom = parseFloat(container.style.paddingBottom || '0') || 0;
    const natural = container.scrollHeight - padBottom;
    const needBottom = (side || inline) && Number.isFinite(floor) ? Math.max(0, Math.ceil(floor + 48 - natural)) : 0;
    if (Math.abs(needBottom - padBottom) > 1) container.style.paddingBottom = needBottom ? `${needBottom}px` : '';

    // Narrow screens: the tapped phrase's note opens just under it
    let float: { top: number; left: number } | null = null;
    if (!side && !inline && active) {
      const rects = container.querySelector<HTMLElement>(`[data-mark="${active}"]`)?.getClientRects();
      const last = rects?.[rects.length - 1];
      if (last) float = { top: Math.round(last.bottom - box.top + 10), left: Math.round(Math.max(0, Math.min(last.left - box.left, colW - Math.min(320, colW)))) };
    }

    setLayout(prev => {
      const same =
        prev &&
        prev.introTop === Math.round(introTop) &&
        prev.float?.top === float?.top &&
        prev.float?.left === float?.left &&
        Object.keys(tops).every(k => prev.tops[k] === tops[k]);
      const sameBoxes = !boxes || (prev?.boxes && Object.keys(boxes).every(k => prev.boxes![k]?.left === boxes![k].left && prev.boxes![k]?.width === boxes![k].width));
      return same && sameBoxes ? prev : { tops, boxes, introTop: Math.round(introTop), float };
    });
    if (remeasure) requestAnimationFrame(() => place());
  }, [container, introEl, intro, chapter, focus.start, focus.end, side, inline, active, colW]);

  useLayoutEffect(() => {
    if (!container) return;
    const run = () => {
      place();
      requestAnimationFrame(draw);
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(container);
    if (introEl) ro.observe(introEl);
    document.fonts?.ready.then(run);
    return () => ro.disconnect();
  }, [container, introEl, place, draw, layoutKey]);

  useLayoutEffect(() => {
    draw();
  }, [layout, draw]);

  // Leaving the discovery: the reader goes back to exactly how it was
  useEffect(
    () => () => {
      if (container) {
        container.style.paddingTop = '';
        container.style.paddingBottom = '';
      }
    },
    [container]
  );

  // Pen-stroke animation: each drawing in order, then the line out to its note
  const order = new Map<MarkId, number>(notes.map((n, i) => [n.id, i]));
  const delaySec = (id: MarkId, extra = 0) => 0.5 + (order.get(id) ?? 0) * 0.28 + extra;
  const delay = (id: MarkId, extra = 0) => `${delaySec(id, extra)}s`;
  const drawn = layout !== null && (drawing.shapes.length > 0 || drawing.lines.length > 0 || notes.length > 0);

  // Once this discovery's marks are on the page: sweep its highlights in, then settle when every stroke is done
  const sweptFor = useRef<string | null>(null);
  useEffect(() => {
    if (!drawn || settled || !container) return;
    if (sweptFor.current !== discovery.id) {
      sweptFor.current = discovery.id;
      container.querySelectorAll<HTMLElement>('[data-mark][data-style="highlight"]').forEach(el => {
        el.animate?.([{ backgroundSize: '0% 100%' }, { backgroundSize: '100% 100%' }], {
          duration: 700,
          delay: delaySec(el.dataset.mark!) * 1000,
          easing: 'ease-out',
          fill: 'backwards',
        });
      });
    }
    const total = delaySec(notes[notes.length - 1]?.id ?? '', 1.2 + 0.9) + 0.3;
    const id = discovery.id;
    const t = window.setTimeout(() => setSettledFor(id), total * 1000);
    return () => window.clearTimeout(t);
  }, [drawn, settled, container, discovery.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const stroke = (id: MarkId, extra = 0): React.CSSProperties =>
    settled ? {} : { strokeDasharray: 1, strokeDashoffset: 1, animation: `wl-draw 0.9s ease-out ${delay(id, extra)} forwards` };
  const shown = layout ? 'visible' : 'hidden';
  const activeNote = active ? notes.find(n => n.id === active) : undefined;

  return (
    <>
      <style>{`@keyframes wl-draw{to{stroke-dashoffset:0}} @keyframes wl-pop{from{opacity:0}to{opacity:1}}`}</style>
      <svg className="pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-visible" style={{ color: INK }} aria-hidden>
        {drawing.shapes.map((s, i) => (
          <path key={`${discovery.id}-s${i}`} d={s.d} pathLength={1} fill="none" stroke="currentColor" strokeWidth={active === s.id ? 2.4 : 1.7} strokeLinecap="round" strokeLinejoin="round" style={stroke(s.id)} />
        ))}
        {drawing.lines.map(l => (
          <g key={`${discovery.id}-l${l.id}`} opacity={active && active !== l.id ? 0.35 : 1} style={{ transition: 'opacity .3s' }}>
            <circle cx={l.x0} cy={l.y0} r={2.5} fill="currentColor" style={settled ? undefined : { opacity: 0, animation: `wl-pop .2s ${delay(l.id, 0.4)} forwards` }} />
            <path
              d={l.leader}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.3}
              strokeLinecap="round"
              strokeDasharray="0.5 5"
              style={settled ? { opacity: 0.75 } : { opacity: 0, animation: `wl-pop .4s ${delay(l.id, 0.4)} forwards` }}
            />
            <path d={l.d} pathLength={1} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" style={stroke(l.id, 0.6)} />
            <circle cx={l.x2} cy={l.y2} r={3} fill="currentColor" style={settled ? undefined : { opacity: 0, animation: `wl-pop .2s ${delay(l.id, 1.2)} forwards` }} />
          </g>
        ))}
      </svg>

      {/* Over the blurred verses above the passage */}
      {intro && (
      <div ref={setIntroEl} data-discovery-intro className="absolute z-[3] rounded-[28px] border px-7 py-6 max-sm:px-5" style={{ ...PANEL_STYLE, left: panelLeft, width: panelW, top: layout?.introTop ?? 0, visibility: shown }}>
        {intro}
      </div>
      )}


      {side &&
        notes.map(({ m, id }) => (
          <NoteCard
            key={id}
            id={id}
            mark={m}
            on={active === id}
            compact
            onToggle={onToggle}
            onGoTo={onGoTo}
            className="absolute z-[2]"
            style={{ width: NOTE_W, left: colW + NOTE_GAP, top: layout?.tops[id] ?? 0, visibility: shown }}
          />
        ))}

      {inline &&
        notes.map(({ m, id }) => (
          <NoteCard
            key={id}
            id={id}
            mark={m}
            on={active === id}
            anchor
            onToggle={onToggle}
            onGoTo={onGoTo}
            className="absolute z-[2] shadow-xl"
            style={{
              width: layout?.boxes?.[id]?.width ?? Math.min(560, colW),
              left: layout?.boxes?.[id]?.left ?? Math.max(0, (colW - Math.min(560, colW)) / 2),
              top: layout?.tops[id] ?? 0,
              visibility: shown,
            }}
          />
        ))}

      {!side && !inline && activeNote && layout?.float && (
        <NoteCard
          id={activeNote.id}
          mark={activeNote.m}
          on
          onToggle={onToggle}
          onGoTo={onGoTo}
          className="absolute z-[4] shadow-2xl"
          style={{ width: Math.min(320, colW), left: layout.float.left, top: layout.float.top }}
        />
      )}
    </>
  );
}

/** One margin note. In the margin it shows two lines until tapped (or its phrase is). */
export function NoteCard({
  id,
  mark,
  on,
  compact,
  anchor,
  onToggle,
  onGoTo,
  className = '',
  style,
}: {
  id: MarkId;
  mark: PassageMark;
  on: boolean;
  compact?: boolean;
  /** Placed by the overlay (open, with a line to its phrase) */
  anchor?: boolean;
  onToggle: (id: MarkId) => void;
  onGoTo: (ref: BibleReference) => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      data-note={compact || anchor ? id : undefined}
      onClick={() => onToggle(id)}
      className={`cursor-pointer rounded-[14px] border px-4 py-3 font-sans transition-[border-color,box-shadow] duration-300 ${className}`}
      style={{ ...style, background: 'hsl(var(--card) / 0.96)', borderColor: on ? INK : 'hsl(var(--foreground) / 0.12)', boxShadow: on ? `0 0 0 3px ${INK_SOFT}` : undefined }}
    >
      <p className="mb-1 font-playfair text-[17px] leading-snug text-foreground">{mark.note.title}</p>
      <p className={`text-[13.5px] leading-relaxed text-foreground/70 ${compact && !on ? 'line-clamp-2' : ''}`}>{mark.note.body}</p>
      {mark.note.cites && (!compact || on) && (
        <p className="mt-1.5 flex flex-wrap gap-x-3 text-[12.5px]">
          {mark.note.cites.map(c => (
            <Cite key={c.label} cite={c} onGoTo={onGoTo} />
          ))}
        </p>
      )}
    </div>
  );
}

function Cite({ cite, onGoTo }: { cite: CitedRef; onGoTo: (ref: BibleReference) => void }) {
  return (
    <button
      type="button"
      onClick={e => {
        e.stopPropagation();
        onGoTo(cite.ref);
      }}
      className="underline decoration-dotted underline-offset-4 hover:decoration-solid"
      style={{ color: INK }}
    >
      {cite.label}
    </button>
  );
}

// ---- The discovery card ----

const SECTION_LABEL = 'text-[11px] font-semibold uppercase tracking-[0.14em]';

/** One collapsible section: a small label over its title */
function Section({ value, label, title, meta, children }: { value: string; label: string; title: string; meta?: string; children: React.ReactNode }) {
  return (
    <AccordionItem value={value} className="border-foreground/[0.08]">
      <AccordionTrigger className="gap-3 py-4 text-left hover:no-underline [&>svg]:text-foreground/50">
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className={SECTION_LABEL} style={{ color: INK }}>
            {label}
          </span>
          <span className="font-playfair text-[19px] font-normal leading-snug text-foreground">{title}</span>
        </span>
        {meta && <span className="shrink-0 text-xs font-normal text-foreground/45">{meta}</span>}
      </AccordionTrigger>
      <AccordionContent className="pb-5">{children}</AccordionContent>
    </AccordionItem>
  );
}

/**
 * Everything around the passage in one card: the heading, then "For context", the thread
 * through Scripture, and ways deeper as accordion sections (one open at a time), with
 * "Continue to your home" at the bottom. Body text matches the Bible reader (16px).
 */
/** Smoothly folds its content to nothing (and back) */
function Collapsible({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div className="grid transition-[grid-template-rows,opacity] duration-300 ease-out" style={{ gridTemplateRows: open ? '1fr' : '0fr', opacity: open ? 1 : 0 }} {...({ inert: open ? undefined : '' } as object)} aria-hidden={!open || undefined}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

export function DiscoveryGuide({
  discovery,
  onGoTo,
  onAskSophia,
  onExit,
  next,
  onGoDeeper,
}: {
  discovery: Discovery;
  onGoTo: (ref: BibleReference) => void;
  onAskSophia: (prompt: string) => void;
  onExit: () => void;
  /** "Keep going": a discovery on the verses that follow */
  next?: { label: string; go: () => void } | null;
  /** "Go deeper with Sophia": Behind the Text on this passage */
  onGoDeeper?: () => void;
}) {
  const navigate = useNavigate();
  const wt = discovery.walkthrough;
  const teaches = wantsTeaching(getQuizData());
  const generated = !!discovery.generated;
  const headerRef = useRef<HTMLElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => setCollapsed(false), [discovery.id]);
  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollTop <= 0) setCollapsed(false);
    // Only when there's more to scroll than the header would give back (or it would flicker open and shut)
    else if (el.scrollTop > 16 && el.scrollHeight - el.clientHeight > (headerRef.current?.offsetHeight ?? 0)) setCollapsed(true);
  };

  return (
    <div className="flex h-full flex-col font-sans not-italic">
      {/* Scrolling down tucks the header away to its one reference line; back at the top it returns */}
      <header ref={headerRef} className={`flex shrink-0 flex-col transition-[padding] duration-300 ${collapsed ? 'pb-3' : 'pb-4'}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col">
            <Collapsible open={!collapsed}>
              <p className={`pb-2.5 ${SECTION_LABEL}`} style={{ color: INK }}>
                {generated ? 'Discovery' : 'Your first discovery'}
              </p>
            </Collapsible>
            <p className="text-[13px] text-foreground/55">
              {wt.label} · about {wt.minutes} minutes
            </p>
          </div>
          {/* Leave discovery mode: back to the plain chapter */}
          <button
            type="button"
            data-tour-id="discovery-dismiss"
            onClick={onExit}
            aria-label="Dismiss discovery"
            title="Dismiss discovery"
            className="-mr-1.5 -mt-1.5 flex size-8 shrink-0 items-center justify-center rounded-full text-foreground/50 transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <Collapsible open={!collapsed}>
          <div className="flex flex-col gap-2.5 pt-2.5">
            <h2 className="font-playfair text-[26px] leading-[1.15] tracking-[-0.3px] text-foreground">{wt.heading}</h2>
            <p className="font-serif text-base italic leading-8 text-foreground/65">{wt.intro}</p>
            {generated && (
              // Sophia wrote this one: say so, and (on hover) how it was checked
              <p className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground/80">
                Written by Sophia
                <Tooltip delayDuration={100}>
                  <TooltipTrigger asChild>
                    <button type="button" aria-label="How this discovery was checked" className="rounded-full text-foreground/50 transition-colors hover:text-foreground/85 focus-visible:text-foreground/85">
                      <Info className="size-4" aria-hidden />
                    </button>
                  </TooltipTrigger>
                  {/* In a portal, so the card's scroll area can't clip it */}
                  <TooltipPortal>
                    <TooltipContent side="bottom" align="start" collisionPadding={16} className="z-[200] max-w-[300px] px-3 py-2.5 text-[12.5px] font-normal leading-relaxed">
                      Every marked phrase, reference and quotation was checked against the Berean Standard Bible. It's still an AI study aid: weigh it against Scripture, and see
                      the sources below.
                    </TooltipContent>
                  </TooltipPortal>
                </Tooltip>
              </p>
            )}
          </div>
        </Collapsible>
      </header>

      <div onScroll={onScroll} className="home-scroll -mx-1 min-h-0 flex-1 overflow-y-auto border-t border-foreground/[0.08] px-1">
        <Accordion type="single" collapsible defaultValue={wt.context.paragraphs.length ? 'context' : 'thread'}>
          {wt.context.paragraphs.length > 0 && (
          <Section value="context" label="For context" title={wt.context.heading}>
            <div className="flex flex-col gap-3 font-serif text-base leading-8 text-foreground/80">
              {wt.context.paragraphs.map(para => (
                <p key={para.slice(0, 24)}>{para}</p>
              ))}
            </div>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
              {wt.context.cites.map(c => (
                <Cite key={c.label} cite={c} onGoTo={onGoTo} />
              ))}
            </p>
          </Section>
          )}

          <Section value="thread" label="The thread" title={wt.threadTitle} meta={`${discovery.thread.rows.length} steps`}>
            <p className="mb-4 text-[14px] leading-relaxed text-foreground/60">{wt.threadSub}</p>
            <ol className="flex flex-col">
              {discovery.thread.rows.map((r, i) => (
                <li key={r.to} className="relative flex gap-4 pb-5">
                  {/* Dashed line on to the next step */}
                  {i < discovery.thread.rows.length - 1 && <span aria-hidden className="absolute bottom-0 left-[19px] top-10" style={{ borderLeft: `1.5px dashed ${INK}` }} />}
                  <span className="relative z-[1] flex size-10 shrink-0 items-center justify-center rounded-full border-[1.5px] bg-background" style={{ borderColor: INK, color: INK }}>
                    <ThreadIcon name={r.icon} size={22} />
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5 pt-1">
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-playfair text-[17px] leading-tight text-foreground">{r.to}</span>
                      {r.from && <span className="text-xs text-foreground/50">over {r.from}, the expected heir</span>}
                    </p>
                    <p className="font-serif text-base leading-7 text-foreground/80">{r.note}</p>
                    <p className="text-xs">
                      <Cite cite={r.cite} onGoTo={onGoTo} />
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="flex flex-col gap-1.5 rounded-[16px] border px-5 py-4" style={{ borderColor: 'rgb(var(--wl-ink) / 0.45)', background: 'rgb(var(--wl-ink) / 0.1)' }}>
              <p className="font-playfair text-[19px] leading-snug text-foreground">{discovery.thread.end.title}</p>
              {wt.finale && <p className="font-serif text-base leading-7 text-foreground/85">{wt.finale}</p>}
              <p className="flex flex-wrap gap-x-4 text-[13px]">
                {discovery.thread.end.cites.map(c => (
                  <Cite key={c.label} cite={c} onGoTo={onGoTo} />
                ))}
              </p>
            </div>
          </Section>

          <Section value="deeper" label="Go deeper" title="Where would you like to go from here?" meta={`${discovery.steps.length + (next ? 1 : 0)} ways`}>
            <p className="mb-3 text-[14px] text-foreground/60">Pick by the time you have.</p>
            <div className="flex flex-col gap-3">
              {/* The next step: a full teaching on this passage */}
              {onGoDeeper && <GoDeeper label={wt.label} onGo={onGoDeeper} />}
              {next && (
                <div className="flex flex-col gap-1.5 rounded-[16px] border border-foreground/[0.09] bg-foreground/[0.03] px-5 py-4">
                  <p className="flex justify-between gap-2 text-[11px] text-foreground/50">
                    <span className="font-semibold uppercase tracking-[0.1em]">Keep going</span>
                    <span>About 6 min</span>
                  </p>
                  <p className="font-playfair text-[17px] leading-snug text-foreground">Continue with {next.label}</p>
                  <p className="font-serif text-[15px] leading-relaxed text-foreground/70">Sophia writes a discovery on the verses that come next.</p>
                  <button
                    type="button"
                    onClick={next.go}
                    className="mt-1.5 h-9 self-start rounded-full bg-foreground px-4 text-[13px] font-medium text-background transition-opacity hover:opacity-90"
                  >
                    Keep going
                  </button>
                </div>
              )}
              {discovery.steps.map(st => (
                <div key={st.id} className="flex flex-col gap-1.5 rounded-[16px] border border-foreground/[0.09] bg-foreground/[0.03] px-5 py-4">
                  <p className="flex justify-between gap-2 text-[11px] text-foreground/50">
                    <span className="font-semibold uppercase tracking-[0.1em]">{st.tag}</span>
                    <span>{st.time}</span>
                  </p>
                  <p className="font-playfair text-[17px] leading-snug text-foreground">{st.label}</p>
                  <p className="font-serif text-[15px] leading-relaxed text-foreground/70">{st.detail}</p>
                  <button
                    type="button"
                    onClick={() => {
                      if (st.kind === 'visit') {
                        markVisited(st.path);
                        navigate(st.path, st.state ? { state: st.state } : undefined);
                      } else if (st.kind === 'sophia' && st.prompt) onAskSophia(st.prompt);
                    }}
                    className="mt-1.5 h-9 self-start rounded-full border border-foreground/25 px-4 text-[13px] font-medium text-foreground transition-colors hover:bg-foreground/[0.06]"
                  >
                    {st.kind === 'sophia' ? 'Reflect with Sophia' : st.tag === 'TimeWalk' ? 'Enter TimeWalk' : 'Open the word study'}
                  </button>
                </div>
              ))}
            </div>
          </Section>

          {generated && discovery.sources && discovery.sources.length > 0 && (
            <Section value="sources" label="Sources" title="Where this comes from" meta={`${discovery.sources.length}`}>
              <ul className="flex flex-col gap-3">
                {discovery.sources.map(src => (
                  <li key={src.label} className="flex flex-col gap-0.5 border-l-2 pl-3" style={{ borderColor: 'rgb(var(--wl-ink) / 0.4)' }}>
                    <span className="text-[13px] font-medium">
                      <Cite cite={src} onGoTo={onGoTo} />
                    </span>
                    <span className="font-serif text-[14px] leading-relaxed text-foreground/70">{src.text}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[12px] leading-relaxed text-foreground/50">
                Scripture quotations from the{' '}
                <a href="https://berean.bible" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
                  Berean Standard Bible
                </a>{' '}
                (public domain), via{' '}
                <a href="https://bible.helloao.org" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
                  bible.helloao.org
                </a>
                . Written by Sophia ({discovery.generated?.model ?? 'AI'}).
              </p>
            </Section>
          )}
        </Accordion>

        {/* Talk it over with Sophia: opens her pane, and she starts the conversation on this passage
            (she already knows the passage, the notes and the thread) */}
        <button
          type="button"
          data-tour-id="discovery-ask"
          onClick={() =>
            onAskSophia(
              `Let's talk about ${wt.label}. What does it show us about God? Then ask me a question to reflect on.`
            )
          }
          className="mt-4 flex w-full items-center gap-2 rounded-full border border-foreground/[0.12] bg-foreground/[0.03] py-1.5 pl-4 pr-1.5 text-left transition-colors hover:border-foreground/25 hover:bg-foreground/[0.06]"
        >
          <span className="min-w-0 flex-1 text-[14px] text-foreground/70">Ask Sophia about this</span>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
            <ArrowRight className="size-4" aria-hidden />
          </span>
        </button>

        {/* After the sections, in the scroll: on to Home (first discovery only) */}
        {!generated && (
        <div className="flex flex-col gap-3 pb-2 pt-5">
          <p className="text-[13px] leading-relaxed text-foreground/60">
            Next: 30 days of deep dives into familiar passages, waiting on your home page{teaches ? ', plus a teaching outline for the group you lead' : ''}.
          </p>
          <button type="button" onClick={() => navigate('/dashboard')} className="flex h-11 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-opacity hover:opacity-90">
            Continue to your home <ArrowRight className="size-4" />
          </button>
        </div>
        )}
        <div className="h-3" />
      </div>

      <footer className="shrink-0 border-t border-foreground/[0.08] pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-foreground/40">Tap a marked phrase to see its note.</p>
          <button type="button" onClick={onExit} className="text-foreground/45 underline-offset-4 hover:text-foreground hover:underline">
            Clear the drawings
          </button>
        </div>
      </footer>
    </div>
  );
}

// ---- While Sophia writes ----

const WRITING_STEPS: { at: number; text: string }[] = [
  { at: 0, text: 'Reading the passage and the verses around it' },
  { at: 5, text: 'Tracing it through the rest of Scripture' },
  { at: 13, text: 'Writing the notes' },
  { at: 21, text: 'Checking every phrase and reference against the BSB' },
  { at: 28, text: 'Drawing it on the page' },
];

/** The discovery card while Sophia writes one (usually 15–35 seconds), or why she couldn't */
export function DiscoveryLoading({ label, error, onRetry, onCancel }: { label: string; error?: string | null; onRetry: () => void; onCancel: () => void }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (error) return;
    setSeconds(0);
    const id = window.setInterval(() => setSeconds(s => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [error, label]);
  const current = WRITING_STEPS.filter(s => s.at <= seconds).length - 1;

  return (
    <div className="flex h-full flex-col gap-5 font-sans not-italic" role="status" aria-live="polite">
      <style>{`@keyframes wl-shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}`}</style>
      <header className="flex flex-col gap-2.5">
        <p className={`flex items-center gap-1.5 ${SECTION_LABEL}`} style={{ color: INK }}>
          <Sparkles className="size-3.5" aria-hidden /> Discovery
        </p>
        <p className="text-[13px] text-foreground/55">{label}</p>
        <h2 className="font-playfair text-[26px] leading-[1.15] tracking-[-0.3px] text-foreground">
          {error ? 'Sophia couldn’t finish this one' : 'Sophia is reading with you…'}
        </h2>
      </header>

      {error ? (
        <>
          <p className="font-serif text-base leading-8 text-foreground/75">{error}</p>
          <div className="flex gap-2">
            <button type="button" onClick={onRetry} className="h-10 rounded-full bg-foreground px-5 text-sm font-medium text-background hover:opacity-90">
              Try again
            </button>
            <button type="button" onClick={onCancel} className="h-10 rounded-full border border-foreground/25 px-5 text-sm font-medium text-foreground hover:bg-foreground/[0.06]">
              Close
            </button>
          </div>
        </>
      ) : (
        <>
          <ol className="flex flex-col gap-3">
            {WRITING_STEPS.map((s, i) => {
              const done = i < current;
              const now = i === current;
              return (
                <li key={s.text} className={`flex items-center gap-3 text-[14px] transition-opacity duration-500 ${i > current ? 'opacity-35' : 'opacity-100'}`}>
                  <span
                    className="flex size-5 shrink-0 items-center justify-center rounded-full border"
                    style={{ borderColor: INK, background: done ? INK : 'transparent' }}
                    aria-hidden
                  >
                    {now && <span className="size-2 animate-pulse rounded-full" style={{ background: INK }} />}
                    {done && <span className="text-[11px] leading-none text-background">✓</span>}
                  </span>
                  <span className={now ? 'text-foreground' : 'text-foreground/70'}>{s.text}</span>
                </li>
              );
            })}
          </ol>
          {/* A sketch of the notes to come */}
          <div className="flex flex-col gap-2.5 pt-2" aria-hidden>
            {[92, 78, 85, 60].map((w, i) => (
              <span
                key={i}
                className="h-3 rounded-full"
                style={{
                  width: `${w}%`,
                  background: 'linear-gradient(90deg, hsl(var(--foreground) / 0.05) 0%, hsl(var(--foreground) / 0.12) 50%, hsl(var(--foreground) / 0.05) 100%)',
                  backgroundSize: '200% 100%',
                  animation: `wl-shimmer 1.8s ease-in-out ${i * 0.15}s infinite`,
                }}
              />
            ))}
          </div>
          <p className="text-[12.5px] leading-relaxed text-foreground/50">
            Every discovery is checked against the Bible text before you see it. After the first time, this passage opens instantly for everyone.
          </p>
          <button type="button" onClick={onCancel} className="self-start text-xs text-foreground/50 underline-offset-4 hover:text-foreground hover:underline">
            Cancel
          </button>
        </>
      )}
    </div>
  );
}

/** Discovery's next step: Sophia teaches the whole passage (Behind the Text) */
function GoDeeper({ label, onGo }: { label: string; onGo: () => void }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[16px] border px-5 py-4" style={{ borderColor: 'rgb(var(--wl-ink) / 0.45)', background: 'rgb(var(--wl-ink) / 0.08)' }}>
      <p className="flex justify-between gap-2 text-[11px] text-foreground/50">
        <span className="font-semibold uppercase tracking-[0.1em]">Go deeper</span>
        <span>About 8 min</span>
      </p>
      <p className="font-playfair text-[17px] leading-snug text-foreground">Behind the Text with Sophia</p>
      <p className="font-serif text-[15px] leading-relaxed text-foreground/70">
        Sophia teaches you through {label}: the setting, the original words, the cross-references and the notes, with the same drawings on the page. Read or listen.
      </p>
      <button
        type="button"
        onClick={onGo}
        className="mt-1.5 flex h-9 items-center gap-1.5 self-start rounded-full bg-foreground px-4 text-[13px] font-medium text-background transition-opacity hover:opacity-90"
      >
        <Sparkles className="size-3.5" aria-hidden /> Go deeper with Sophia
      </button>
    </div>
  );
}
