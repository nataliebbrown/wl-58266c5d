// ============ Annotations drawn on the Bible reader ============
//
// A first discovery opens on the real reader: the passage stays clear while the
// verses around it fade and blur, its phrases are circled, underlined and
// highlighted, and lines run out to margin notes. Above the passage sits a
// "For context" card; after it, the thread through Scripture and ways deeper.

import { Fragment, useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getQuizData } from '@/lib/onboardingState';
import { markVisited } from '@/lib/home/beginner';
import { wantsTeaching, type CitedRef, type Discovery, type MarkStyle, type PassageMark } from '@/lib/home/discoveries';
import type { BibleReference } from '@/lib/bibleApi';
import { ThreadIcon } from './ThreadIcon';

/** Ink for the drawings: a warm study-Bible ochre */
export const INK = '#D9AE7A';
export const INK_SOFT = 'rgba(217,174,122,0.26)';

/** Margin notes: width, gap from the reading column, space between notes */
const NOTE_W = 200;
const NOTE_GAP = 24;
const NOTE_SPACE = 12;
/** Space between the passage and the panels above and below it */
const PANEL_GAP = 32;
/** The panels float over the blurred verses */
const PANEL_STYLE: React.CSSProperties = {
  background: 'rgba(12,12,14,0.86)',
  backdropFilter: 'blur(18px)',
  WebkitBackdropFilter: 'blur(18px)',
  borderColor: 'rgba(255,255,255,0.09)',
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
              background: style === 'highlight' || on ? `linear-gradient(transparent ${on ? 8 : 52}%, ${INK_SOFT} ${on ? 8 : 52}%)` : undefined,
              color: on ? '#fff' : undefined,
              transition: 'background .3s, color .3s',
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
  after,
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
  after: (width: number) => React.ReactNode;
}) {
  const [drawing, setDrawing] = useState<Drawing>({ shapes: [], lines: [] });
  const [layout, setLayout] = useState<{ tops: Record<MarkId, number>; introTop: number; afterTop: number; float: { top: number; left: number } | null } | null>(null);
  const [introEl, setIntroEl] = useState<HTMLDivElement | null>(null);
  const [afterEl, setAfterEl] = useState<HTMLDivElement | null>(null);
  // The pen draws once; after that, redraws (resize, text size) appear instantly
  const [settled, setSettled] = useState(false);

  const colW = container?.clientWidth ?? 680;
  // Notes fit in the margin when there's room for them beside the column
  const side = readerWidth >= colW + 2 * (NOTE_W + NOTE_GAP);
  // Centred on the column; when the intro card is on the left, the panel keeps clear of it
  // and runs from the column's left edge across the notes margin instead
  const panelW = intro ? Math.max(0, Math.min(readerWidth - 16, 1000)) : colW + (side ? NOTE_GAP + NOTE_W : 0);
  const panelLeft = intro ? (colW - panelW) / 2 : 0;
  const focus = focusRange(discovery);
  const chapter = discovery.walkthrough.chapter;
  const notes = discovery.walkthrough.verses.flatMap(v => (v.marks ?? []).map((m, i) => ({ m, id: markId(v.n, i) })));

  const draw = useCallback(() => {
    if (!container) return;
    const box = container.getBoundingClientRect();
    const shapes: Drawing['shapes'] = [];
    const lines: Drawing['lines'] = [];
    const used: number[] = [];
    container.querySelectorAll<HTMLElement>('[data-mark]').forEach(el => {
      const id = el.dataset.mark!;
      const rects = Array.from(el.getClientRects()).filter(r => r.width > 1);
      if (!rects.length) return;
      // A circle only reads as one when the phrase sits on one line; a wrapped phrase is underlined
      const style = (el.dataset.style === 'circle' && rects.length > 1 ? 'underline' : el.dataset.style) as MarkStyle;
      const rel = rects.map(r => ({ x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height }));
      if (style === 'circle') rel.forEach(r => shapes.push({ id, d: roughEllipse(r.x, r.y + r.h * 0.08, r.w, r.h * 0.84) }));
      else if (style === 'underline') rel.forEach(r => shapes.push({ id, d: roughUnderline(r.x, r.x + r.w, r.y + r.h * 0.95) }));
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
  }, [container, side]);

  const place = useCallback(() => {
    if (!container || !afterEl || (intro && !introEl)) return;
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

    // Notes: one stack, in order, centred on the passage, so some sit above it and some below
    const tops: Record<MarkId, number> = {};
    const noteEls = Array.from(container.querySelectorAll<HTMLElement>('[data-note]'));
    const stackH = noteEls.reduce((h, n) => h + n.offsetHeight, 0) + NOTE_SPACE * Math.max(0, noteEls.length - 1);
    const passageTop = Math.min(topOf(start), topOf(heading)) - box.top;
    let y = Math.round((passageTop + focusBottom) / 2 - stackH / 2);
    noteEls.forEach(note => {
      tops[note.dataset.note!] = y;
      y += note.offsetHeight + NOTE_SPACE;
    });
    const floor = noteEls.length ? y : -Infinity;

    // The thread and next steps start below the passage (and below the notes beside it)
    const afterTop = Math.max(focusBottom + PANEL_GAP, side && Number.isFinite(floor) ? floor + 12 : 0);
    // Room below, only if the chapter ends before the panel does
    const padBottom = parseFloat(container.style.paddingBottom || '0') || 0;
    const natural = container.scrollHeight - padBottom;
    const needBottom = Math.max(0, Math.ceil(afterTop + afterEl.offsetHeight + 48 - natural));
    if (Math.abs(needBottom - padBottom) > 1) container.style.paddingBottom = needBottom ? `${needBottom}px` : '';

    // Narrow screens: the tapped phrase's note opens just under it
    let float: { top: number; left: number } | null = null;
    if (!side && active) {
      const rects = container.querySelector<HTMLElement>(`[data-mark="${active}"]`)?.getClientRects();
      const last = rects?.[rects.length - 1];
      if (last) float = { top: Math.round(last.bottom - box.top + 10), left: Math.round(Math.max(0, Math.min(last.left - box.left, colW - Math.min(320, colW)))) };
    }

    setLayout(prev => {
      const same =
        prev &&
        prev.introTop === Math.round(introTop) &&
        prev.afterTop === Math.round(afterTop) &&
        prev.float?.top === float?.top &&
        prev.float?.left === float?.left &&
        Object.keys(tops).every(k => prev.tops[k] === tops[k]);
      return same ? prev : { tops, introTop: Math.round(introTop), afterTop: Math.round(afterTop), float };
    });
  }, [container, introEl, afterEl, intro, chapter, focus.start, focus.end, side, active, colW]);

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
    if (afterEl) ro.observe(afterEl);
    document.fonts?.ready.then(run);
    return () => ro.disconnect();
  }, [container, introEl, afterEl, place, draw, layoutKey]);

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

  useEffect(() => {
    const t = window.setTimeout(() => setSettled(true), 2800);
    return () => window.clearTimeout(t);
  }, []);

  // Pen-stroke animation: each drawing in order, then the line out to its note
  const order = new Map<MarkId, number>(notes.map((n, i) => [n.id, i]));
  const delay = (id: MarkId, extra = 0) => `${0.5 + (order.get(id) ?? 0) * 0.28 + extra}s`;
  const stroke = (id: MarkId, extra = 0): React.CSSProperties =>
    settled ? {} : { strokeDasharray: 1, strokeDashoffset: 1, animation: `wl-draw 0.9s ease-out ${delay(id, extra)} forwards` };
  const shown = layout ? 'visible' : 'hidden';
  const activeNote = active ? notes.find(n => n.id === active) : undefined;

  return (
    <>
      <style>{`@keyframes wl-draw{to{stroke-dashoffset:0}} @keyframes wl-pop{from{opacity:0}to{opacity:1}}`}</style>
      <svg className="pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-visible" aria-hidden>
        {drawing.shapes.map((s, i) => (
          <path key={`s${i}`} d={s.d} pathLength={1} fill="none" stroke={INK} strokeWidth={active === s.id ? 2.4 : 1.7} strokeLinecap="round" strokeLinejoin="round" style={stroke(s.id)} />
        ))}
        {drawing.lines.map(l => (
          <g key={`l${l.id}`} opacity={active && active !== l.id ? 0.35 : 1} style={{ transition: 'opacity .3s' }}>
            <circle cx={l.x0} cy={l.y0} r={2.5} fill={INK} style={settled ? undefined : { opacity: 0, animation: `wl-pop .2s ${delay(l.id, 0.4)} forwards` }} />
            <path
              d={l.leader}
              fill="none"
              stroke={INK}
              strokeWidth={1.3}
              strokeLinecap="round"
              strokeDasharray="0.5 5"
              style={settled ? { opacity: 0.75 } : { opacity: 0, animation: `wl-pop .4s ${delay(l.id, 0.4)} forwards` }}
            />
            <path d={l.d} pathLength={1} fill="none" stroke={INK} strokeWidth={1.4} strokeLinecap="round" style={stroke(l.id, 0.6)} />
            <circle cx={l.x2} cy={l.y2} r={3} fill={INK} style={settled ? undefined : { opacity: 0, animation: `wl-pop .2s ${delay(l.id, 1.2)} forwards` }} />
          </g>
        ))}
      </svg>

      {/* Over the blurred verses above the passage */}
      {intro && (
      <div ref={setIntroEl} data-discovery-intro className="absolute z-[3] rounded-[28px] border px-7 py-6 max-sm:px-5" style={{ ...PANEL_STYLE, left: panelLeft, width: panelW, top: layout?.introTop ?? 0, visibility: shown }}>
        {intro}
      </div>
      )}

      {/* Over the blurred verses after it */}
      <div ref={setAfterEl} className="absolute z-[3] rounded-[28px] border px-7 py-8 max-sm:px-5" style={{ ...PANEL_STYLE, left: panelLeft, width: panelW, top: layout?.afterTop ?? 0, visibility: shown }}>
        {after(panelW - 56)}
      </div>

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

      {!side && activeNote && layout?.float && (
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
  onToggle,
  onGoTo,
  className = '',
  style,
}: {
  id: MarkId;
  mark: PassageMark;
  on: boolean;
  compact?: boolean;
  onToggle: (id: MarkId) => void;
  onGoTo: (ref: BibleReference) => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      data-note={compact ? id : undefined}
      onClick={() => onToggle(id)}
      className={`cursor-pointer rounded-[14px] border px-4 py-3 font-sans transition-[border-color,box-shadow] duration-300 ${className}`}
      style={{ ...style, background: 'rgba(20,20,22,0.92)', borderColor: on ? INK : 'rgba(255,255,255,0.1)', boxShadow: on ? `0 0 0 3px ${INK_SOFT}` : undefined }}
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

// ---- Before the passage ----

/** Heading, intro, and the "For context" card, just above the passage */
export function DiscoveryIntro({ discovery, onGoTo, onExit }: { discovery: Discovery; onGoTo: (ref: BibleReference) => void; onExit: () => void }) {
  const wt = discovery.walkthrough;
  // Body text matches the Bible reader's (16px, 2rem lines)
  return (
    <div className="flex flex-col gap-5 font-sans not-italic">
      <header className="flex flex-col gap-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: INK }}>
          Your first discovery
        </p>
        <p className="text-[13px] text-foreground/55">
          {wt.label} · about {wt.minutes} minutes
        </p>
        <h2 className="font-playfair text-[26px] leading-[1.15] tracking-[-0.3px] text-foreground">{wt.heading}</h2>
        <p className="font-serif text-base italic leading-8 text-foreground/65">{wt.intro}</p>
      </header>

      <section className="rounded-[18px] border border-white/[0.09] bg-white/[0.03] px-5 py-4" aria-labelledby="wt-context">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: INK }}>
          For context
        </p>
        <h3 id="wt-context" className="mt-1.5 font-playfair text-[19px] leading-snug text-foreground">
          {wt.context.heading}
        </h3>
        <div className="mt-2 flex flex-col gap-3 font-serif text-base leading-8 text-foreground/80">
          {wt.context.paragraphs.map(para => (
            <p key={para.slice(0, 24)}>{para}</p>
          ))}
        </div>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
          {wt.context.cites.map(c => (
            <Cite key={c.label} cite={c} onGoTo={onGoTo} />
          ))}
        </p>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <p className="text-foreground/40">Tap a marked phrase to see its note.</p>
        <button type="button" onClick={onExit} className="text-foreground/45 underline-offset-4 hover:text-foreground hover:underline">
          Clear the drawings
        </button>
      </div>
    </div>
  );
}

// ---- After the passage ----

/** The thread through Scripture, ways deeper, and on to Home */
export function DiscoveryAfter({ discovery, onGoTo, onAskSophia, width }: { discovery: Discovery; onGoTo: (ref: BibleReference) => void; onAskSophia: (prompt: string) => void; width: number }) {
  const navigate = useNavigate();
  const wt = discovery.walkthrough;
  const across = width >= 780;
  const teaches = wantsTeaching(getQuizData());

  return (
    <div className="flex flex-col font-sans not-italic">
      <section className="flex flex-col gap-3" aria-labelledby="wt-thread">
        <h2 id="wt-thread" className="font-playfair text-[32px] leading-tight text-foreground">
          {wt.threadTitle}
        </h2>
        <p className="max-w-[66ch] text-[15px] leading-relaxed text-foreground/60">{wt.threadSub}</p>
        <ol className={`mt-5 ${across ? 'grid grid-cols-6' : 'flex flex-col'}`}>
          {discovery.thread.rows.map((r, i) => {
            const lastRow = i === discovery.thread.rows.length - 1;
            return (
              <li key={r.to} className={`relative ${across ? 'pr-4' : 'flex gap-4 pb-6'}`}>
                {/* Dashed line on to the next step */}
                {!lastRow && (
                  <span
                    aria-hidden
                    className="absolute"
                    style={across ? { top: 32, left: 64, right: 0, borderTop: `2px dashed ${INK}` } : { top: 64, bottom: 0, left: 31, borderLeft: `2px dashed ${INK}` }}
                  />
                )}
                <span className="relative z-[1] flex size-16 shrink-0 items-center justify-center rounded-full border-2 bg-[#141414]" style={{ borderColor: INK, color: INK }}>
                  <ThreadIcon name={r.icon} size={34} />
                </span>
                <div className={across ? 'mt-3' : ''}>
                  <h3 className="font-playfair text-[20px] leading-tight text-foreground">{r.to}</h3>
                  {r.from && <p className="text-xs text-foreground/50">over {r.from}, the expected heir</p>}
                  <p className="mt-1.5 font-serif text-[16px] leading-snug text-foreground/80">{r.note}</p>
                  <p className="mt-1 text-xs">
                    <Cite cite={r.cite} onGoTo={onGoTo} />
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="mt-6 flex flex-col gap-2 rounded-[22px] border px-7 py-6" style={{ borderColor: 'rgba(217,174,122,0.45)', background: 'rgba(217,174,122,0.12)' }}>
          <h3 className="font-playfair text-[28px] leading-tight text-foreground">{discovery.thread.end.title}</h3>
          <p className="font-serif text-[18px] leading-relaxed text-foreground/85">{wt.finale}</p>
          <p className="flex flex-wrap gap-x-4 text-sm">
            {discovery.thread.end.cites.map(c => (
              <Cite key={c.label} cite={c} onGoTo={onGoTo} />
            ))}
          </p>
        </div>
      </section>

      <section className="mt-16 flex flex-col gap-3" aria-labelledby="wt-next">
        <h2 id="wt-next" className="font-playfair text-[32px] leading-tight text-foreground">
          Where would you like to go from here?
        </h2>
        <p className="text-[15px] text-foreground/60">Three ways deeper into what you just read. Pick by the time you have.</p>
        <div className={`mt-4 grid gap-4 ${across ? 'grid-cols-3' : 'grid-cols-1'}`}>
          {discovery.steps.map((st, i) => (
            <div key={st.id} className="flex flex-col gap-2.5 rounded-[22px] border border-white/[0.1] bg-white/[0.03] p-6">
              <p className="flex justify-between gap-2 text-xs text-foreground/50">
                <span className="font-semibold uppercase tracking-[0.1em]">{st.tag}</span>
                <span>{st.time}</span>
              </p>
              <h3 className="font-playfair text-[21px] leading-snug text-foreground">{st.label}</h3>
              <p className="flex-1 font-serif text-[16px] leading-relaxed text-foreground/70">{st.detail}</p>
              <button
                type="button"
                onClick={() => {
                  if (st.kind === 'visit') {
                    markVisited(st.path);
                    navigate(st.path, st.state ? { state: st.state } : undefined);
                  } else if (st.kind === 'sophia' && st.prompt) onAskSophia(st.prompt);
                }}
                className={`mt-1 h-10 self-start rounded-full px-5 text-sm font-medium transition-colors ${i === 0 ? 'bg-white text-black hover:bg-white/90' : 'border border-white/25 text-foreground hover:bg-white/[0.08]'}`}
              >
                {st.kind === 'sophia' ? 'Reflect with Sophia' : st.tag === 'TimeWalk' ? 'Enter TimeWalk' : 'Open the word study'}
              </button>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-5 border-t border-white/[0.1] pt-8">
          <p className="max-w-[54ch] font-serif text-[19px] leading-relaxed text-foreground/85">
            That’s your first discovery. Your home page now has a 30-day journey built from it{teaches ? ', plus a teaching outline for the group you lead' : ''}.
          </p>
          <button type="button" onClick={() => navigate('/dashboard')} className="flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-medium text-black transition-colors hover:bg-white/90">
            Continue to your home <ArrowRight className="size-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
