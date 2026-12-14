import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, NotebookText, Type } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getQuizData } from '@/lib/onboardingState';
import { markVisited } from '@/lib/home/beginner';
import { wantsTeaching, type CitedRef, type Discovery, type MarkStyle, type PassageMark } from '@/lib/home/discoveries';
import type { BibleReference } from '@/lib/bibleApi';
import { ThreadIcon } from './ThreadIcon';

/** Ink for the drawings: a warm study-Bible ochre */
const INK = '#D9AE7A';
const INK_SOFT = 'rgba(217,174,122,0.26)';

/** Below this width the notes sit under each verse and the lines are left out */
const SIDE_NOTES_MIN = 760;
/** Thread steps run across the page from this width; below it they stack */
const THREAD_ROW_MIN = 860;
const TEXT_SIZES = ['text-[21px]', 'text-[24px]', 'text-[27px]'];
/** Margin notes: column width, gap from the text, inset from the page edge, space between notes */
const NOTE_W = 260;
const NOTE_GAP = 56;
const NOTE_INSET = 40;
const NOTE_SPACE = 12;

interface Props {
  discovery: Discovery;
  /** Open a cited passage (leaves the walkthrough, with a way back) */
  onGoTo: (ref: BibleReference) => void;
  /** Read the whole chapter in the normal reader */
  onReadChapter: () => void;
  onAskSophia: (prompt: string) => void;
  studyPaneOpen: boolean;
  onToggleStudyPane: () => void;
}

type MarkId = string;
const markId = (verse: number, i: number): MarkId => `${verse}-${i}`;

/** Split a verse into plain text and marked phrases (each phrase's first occurrence, no overlaps) */
function segments(text: string, marks: PassageMark[] = []) {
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
  w: number;
  h: number;
}

export function PassageWalkthrough({ discovery, onGoTo, onReadChapter, onAskSophia, studyPaneOpen, onToggleStudyPane }: Props) {
  const navigate = useNavigate();
  const wt = discovery.walkthrough;
  const pageRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [size, setSize] = useState(1);
  const [active, setActive] = useState<MarkId | null>(null);
  const [drawing, setDrawing] = useState<Drawing>({ shapes: [], lines: [], w: 0, h: 0 });
  /** Margin notes: each sits beside its phrase, pushed down only to clear the note above */
  const [notePos, setNotePos] = useState<{ tops: Record<MarkId, number>; bottom: number } | null>(null);
  // The pen draws once; after that, redraws (resize, text size) appear instantly
  const [settled, setSettled] = useState(false);
  const side = width >= SIDE_NOTES_MIN;
  const teaches = wantsTeaching(getQuizData());

  // Track the column width (the study pane opening or closing changes it)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const measure = useCallback(() => {
    const page = pageRef.current;
    if (!page) return;
    const box = page.getBoundingClientRect();
    const shapes: Drawing['shapes'] = [];
    const lines: Drawing['lines'] = [];
    const used: number[] = [];
    page.querySelectorAll<HTMLElement>('[data-mark]').forEach(el => {
      const id = el.dataset.mark!;
      const rects = Array.from(el.getClientRects()).filter(r => r.width > 1);
      if (!rects.length) return;
      // A circle only reads as one when the phrase sits on one line; a wrapped phrase is underlined
      const style = (el.dataset.style === 'circle' && rects.length > 1 ? 'underline' : el.dataset.style) as MarkStyle;
      const rel = rects.map(r => ({ x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height }));
      if (style === 'circle') {
        // One loop per line the phrase runs across
        rel.forEach(r => shapes.push({ id, d: roughEllipse(r.x, r.y + r.h * 0.12, r.w, r.h * 0.76) }));
      } else if (style === 'underline') {
        rel.forEach(r => shapes.push({ id, d: roughUnderline(r.x, r.x + r.w, r.y + r.h * 0.92) }));
      }
      if (!side) return;
      const note = page.querySelector<HTMLElement>(`[data-note="${id}"]`);
      if (!note) return;
      const n = note.getBoundingClientRect();
      const last = rel[rel.length - 1];
      // Leave from the end of the phrase, just below its line, so the leader runs in the gap
      // between lines instead of underlining the words that follow
      const x0 = last.x + last.w + (style === 'circle' ? 8 : 3);
      let y0 = last.y + last.h + (style === 'circle' ? 5 : 4);
      while (used.some(u => Math.abs(u - y0) < 5)) y0 += 6;
      used.push(y0);
      const x1 = Math.max(x0 + 4, n.left - box.left - NOTE_GAP + 12);
      const x2 = n.left - box.left - 6;
      const y2 = n.top - box.top + 20;
      const cx = (x1 + x2) / 2;
      lines.push({ id, x0, y0, x2, y2, leader: `M${x0},${y0} L${x1},${y0}`, d: `M${x1},${y0} C${cx},${y0} ${cx},${y2} ${x2},${y2}` });
    });
    setDrawing({ shapes, lines, w: box.width, h: box.height });
  }, [side]);

  /** Put each margin note beside its phrase; returns true if anything moved */
  const placeNotes = useCallback(() => {
    const page = pageRef.current;
    if (!page || !side) return false;
    const box = page.getBoundingClientRect();
    const tops: Record<MarkId, number> = {};
    let floor = 0;
    page.querySelectorAll<HTMLElement>('[data-note]').forEach(note => {
      const id = note.dataset.note!;
      const mark = page.querySelector<HTMLElement>(`[data-mark="${id}"]`);
      const first = mark?.getClientRects()[0];
      const want = first ? first.top - box.top - 8 : floor;
      const top = Math.max(want, floor);
      tops[id] = Math.round(top);
      floor = top + note.offsetHeight + NOTE_SPACE;
    });
    const next = { tops, bottom: Math.round(floor) };
    let moved = false;
    setNotePos(prev => {
      if (prev && prev.bottom === next.bottom && Object.keys(tops).every(k => prev.tops[k] === tops[k])) return prev;
      moved = true;
      return next;
    });
    return moved;
  }, [side]);

  const layout = useCallback(() => {
    // Notes move first; the drawing follows once they've settled (see the effect below)
    if (!placeNotes()) measure();
  }, [placeNotes, measure]);

  useLayoutEffect(() => {
    layout();
    const page = pageRef.current;
    if (!page) return;
    const ro = new ResizeObserver(() => layout());
    ro.observe(page);
    document.fonts?.ready.then(() => layout());
    return () => ro.disconnect();
  }, [layout, size, width, active]);

  useLayoutEffect(() => {
    measure();
  }, [notePos, measure]);

  useEffect(() => {
    const t = window.setTimeout(() => setSettled(true), 2600);
    return () => window.clearTimeout(t);
  }, []);

  const toggle = (id: MarkId) => setActive(a => (a === id ? null : id));
  const cite = (c: CitedRef) => (
    <button key={c.label} type="button" onClick={() => onGoTo(c.ref)} className="underline decoration-dotted underline-offset-4 hover:decoration-solid" style={{ color: INK }}>
      {c.label}
    </button>
  );

  // Pen-stroke animation: each drawing in order, then the line out to its note
  const order = new Map<MarkId, number>();
  wt.verses.forEach(v => v.marks?.forEach((_, i) => order.set(markId(v.n, i), order.size)));
  const delay = (id: MarkId, extra = 0) => `${0.35 + (order.get(id) ?? 0) * 0.28 + extra}s`;
  const stroke = (id: MarkId, extra = 0): React.CSSProperties =>
    settled ? {} : { strokeDasharray: 1, strokeDashoffset: 1, animation: `wl-draw 0.9s ease-out ${delay(id, extra)} forwards` };

  return (
    <div className="flex h-full flex-col">
      <style>{`@keyframes wl-draw{to{stroke-dashoffset:0}} @keyframes wl-pop{from{opacity:0}to{opacity:1}}`}</style>

      {/* Toolbar: the study pane opens from the button beside the text size */}
      <div className="flex h-12 flex-shrink-0 items-center justify-between gap-3 border-b border-border/20 px-4 font-sans">
        <p className="truncate text-sm text-foreground/60">
          <span className="text-foreground/90">Your first discovery</span> · {wt.label}
        </p>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" className="h-8 text-xs text-muted-foreground" onClick={onReadChapter}>
            Read all of {wt.book === 'Psalms' ? 'Psalm' : wt.book} {wt.chapter}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={`h-8 w-8 ${studyPaneOpen ? 'bg-foreground/[0.08] text-foreground' : 'text-muted-foreground'}`}
            onClick={onToggleStudyPane}
            aria-pressed={studyPaneOpen}
            title={studyPaneOpen ? 'Hide study notes' : 'Show study notes'}
            aria-label={studyPaneOpen ? 'Hide study notes' : 'Show study notes'}
          >
            <NotebookText className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => setSize(s => (s + 1) % TEXT_SIZES.length)} title="Change text size" aria-label="Change text size">
            <Type className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div ref={wrapRef} className="mx-auto w-full max-w-[1040px] px-6 pb-20 pt-8 sm:px-10">
          {/* Heading */}
          <header className="flex max-w-[720px] flex-col gap-3">
            <p className="font-sans text-sm text-foreground/55">
              {wt.label} · about {wt.minutes} minutes
            </p>
            <h1 className="font-playfair text-[40px] leading-[1.1] tracking-[-0.5px] text-foreground max-sm:text-[30px]">{wt.heading}</h1>
            <p className="font-serif text-[19px] italic leading-relaxed text-foreground/65">{wt.intro}</p>
            <p className="font-sans text-xs text-foreground/40">Tap a marked phrase to see its note.</p>
          </header>

          {/* For context: what was going on before these verses */}
          <section className="mt-8 rounded-[20px] border border-white/[0.09] bg-white/[0.03] px-6 py-5 sm:px-7" aria-labelledby="wt-context">
            <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: INK }}>
              For context
            </p>
            <h2 id="wt-context" className="mt-1.5 font-playfair text-[22px] leading-snug text-foreground">
              {wt.context.heading}
            </h2>
            <div className="mt-3 flex flex-col gap-3 font-serif text-[17px] leading-relaxed text-foreground/80">
              {wt.context.paragraphs.map(para => (
                <p key={para.slice(0, 24)}>{para}</p>
              ))}
            </div>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-sans text-[13px]">{wt.context.cites.map(cite)}</p>
          </section>

          {/* The page, drawn on */}
          <div ref={pageRef} className="relative mt-8">
            <svg className="pointer-events-none absolute inset-0 z-[1] overflow-visible" width={drawing.w} height={drawing.h} aria-hidden>
              {drawing.shapes.map((s, i) => (
                <path
                  key={`s${i}`}
                  d={s.d}
                  pathLength={1}
                  fill="none"
                  stroke={INK}
                  strokeWidth={active === s.id ? 2.4 : 1.7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={stroke(s.id)}
                />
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
                    opacity={0.75}
                    style={settled ? undefined : { opacity: 0, animation: `wl-pop .4s ${delay(l.id, 0.4)} forwards` }}
                  />
                  <path d={l.d} pathLength={1} fill="none" stroke={INK} strokeWidth={1.4} strokeLinecap="round" style={stroke(l.id, 0.6)} />
                  <circle cx={l.x2} cy={l.y2} r={3} fill={INK} style={settled ? undefined : { opacity: 0, animation: `wl-pop .2s ${delay(l.id, 1.2)} forwards` }} />
                </g>
              ))}
            </svg>

            <article
              className="rounded-[4px_24px_24px_4px] border border-white/[0.09] bg-white/[0.025] px-6 py-6 sm:px-10 sm:py-8"
              style={{ boxShadow: `inset 8px 0 0 ${INK_SOFT}`, minHeight: side && notePos ? notePos.bottom + 32 : undefined }}
              aria-label={`${wt.label} with study notes`}
            >
              <div className="mb-5 flex justify-between gap-3 font-sans text-xs font-semibold uppercase tracking-[0.12em] text-foreground/45">
                <span>
                  {wt.book === 'Psalms' ? 'Psalm' : wt.book} {wt.chapter}
                </span>
                <span>Berean Standard Bible</span>
              </div>

              {wt.verses.map(v => {
                const notes = (v.marks ?? []).map((m, i) => ({ m, id: markId(v.n, i) }));
                return (
                  <div key={v.n} className="flex flex-col gap-3 py-2">
                    <p
                      data-verse-text
                      className={`font-serif leading-[1.75] ${TEXT_SIZES[size]} ${v.context ? 'text-foreground/45' : 'text-foreground/90'}`}
                      style={side ? { paddingRight: NOTE_W + NOTE_GAP } : undefined}
                    >
                      <sup className="mr-1.5 font-sans text-[12px] font-semibold" style={{ color: INK }}>
                        {v.n}
                      </sup>
                      {segments(v.text, v.marks).map((seg, k) => {
                        if (!seg.mark) return <Fragment key={k}>{seg.text}</Fragment>;
                        const id = markId(v.n, seg.mark.i);
                        const on = active === id;
                        const style = seg.mark.m.style;
                        return (
                          <span
                            key={k}
                            role="button"
                            tabIndex={0}
                            data-mark={id}
                            data-style={style}
                            onClick={() => toggle(id)}
                            onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle(id))}
                            aria-label={`${seg.mark.m.phrase}: ${seg.mark.m.note.title}`}
                            className="cursor-pointer rounded-[2px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#D9AE7A]/60"
                            style={{
                              background:
                                style === 'highlight' || on ? `linear-gradient(transparent ${on ? 8 : 52}%, ${INK_SOFT} ${on ? 8 : 52}%)` : undefined,
                              color: on ? '#fff' : undefined,
                            }}
                          >
                            {seg.text}
                          </span>
                        );
                      })}
                    </p>

                    {notes.length > 0 && (
                      <div className={side ? 'contents' : 'flex flex-col gap-3 border-l-2 pl-4'} style={side ? undefined : { borderColor: INK }}>
                        {notes.map(({ m, id }) => {
                          const on = active === id;
                          return (
                            <div
                              key={id}
                              data-note={id}
                              onClick={() => toggle(id)}
                              className={`cursor-pointer rounded-[14px] border px-4 py-3 font-sans transition-[border-color,box-shadow] duration-300 ${side ? 'absolute z-[2]' : ''}`}
                              style={{
                                ...(side ? { width: NOTE_W, right: NOTE_INSET, top: notePos?.tops[id] ?? 0, visibility: notePos ? 'visible' : 'hidden' } : {}),
                                background: 'rgba(20,20,22,0.92)',
                                borderColor: on ? INK : 'rgba(255,255,255,0.1)',
                                boxShadow: on ? `0 0 0 3px ${INK_SOFT}` : undefined,
                              }}
                            >
                              <p className="mb-1 font-playfair text-[17px] leading-snug text-foreground">{m.note.title}</p>
                              {/* In the margin, a note shows two lines until it's tapped (or its phrase is) */}
                              <p className={`text-[13.5px] leading-relaxed text-foreground/70 ${side && !on ? 'line-clamp-2' : ''}`}>{m.note.body}</p>
                              {m.note.cites && (!side || on) && <p className="mt-1.5 flex flex-wrap gap-x-3 text-[12.5px]">{m.note.cites.map(cite)}</p>}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </article>
          </div>
          <p className="mt-4 font-sans text-xs text-foreground/40">Scripture quotations from the Berean Standard Bible (public domain).</p>

          {/* The thread through Scripture */}
          <section className="mt-16 flex flex-col gap-3" aria-labelledby="wt-thread">
            <h2 id="wt-thread" className="font-playfair text-[34px] leading-tight text-foreground">
              {wt.threadTitle}
            </h2>
            <p className="max-w-[66ch] font-sans text-[15px] leading-relaxed text-foreground/60">{wt.threadSub}</p>
            <ol className={`mt-5 ${width >= THREAD_ROW_MIN ? 'grid grid-cols-6' : 'flex flex-col'}`}>
              {discovery.thread.rows.map((r, i) => {
                const across = width >= THREAD_ROW_MIN;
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
                      {r.from && <p className="font-sans text-xs text-foreground/50">over {r.from}, the expected heir</p>}
                      <p className="mt-1.5 font-serif text-[16px] leading-snug text-foreground/80">{r.note}</p>
                      <p className="mt-1 font-sans text-xs">{cite(r.cite)}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
            <div className="mt-6 flex flex-col gap-2 rounded-[22px] border px-7 py-6" style={{ borderColor: 'rgba(217,174,122,0.45)', background: 'rgba(217,174,122,0.12)' }}>
              <h3 className="font-playfair text-[28px] leading-tight text-foreground">{discovery.thread.end.title}</h3>
              <p className="font-serif text-[18px] leading-relaxed text-foreground/85">{wt.finale}</p>
              <p className="flex flex-wrap gap-x-4 font-sans text-sm">{discovery.thread.end.cites.map(cite)}</p>
            </div>
          </section>

          {/* Where next */}
          <section className="mt-16 flex flex-col gap-3" aria-labelledby="wt-next">
            <h2 id="wt-next" className="font-playfair text-[34px] leading-tight text-foreground">
              Where would you like to go from here?
            </h2>
            <p className="font-sans text-[15px] text-foreground/60">Three ways deeper into what you just read. Pick by the time you have.</p>
            <div className={`mt-4 grid gap-4 ${width >= THREAD_ROW_MIN ? 'grid-cols-3' : 'grid-cols-1'}`}>
              {discovery.steps.map((st, i) => (
                <div key={st.id} className="flex flex-col gap-2.5 rounded-[22px] border border-white/[0.1] bg-white/[0.03] p-6 font-sans">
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
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="flex h-11 items-center gap-2 rounded-full bg-white px-6 font-sans text-sm font-medium text-black transition-colors hover:bg-white/90"
              >
                Continue to your home <ArrowRight className="size-4" />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
