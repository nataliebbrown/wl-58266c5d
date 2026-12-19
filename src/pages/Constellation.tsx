// ============ Your constellation ============
//
// A night sky where every star is something true of God. Stars shine as the
// reader meets Him in the app (reading, studies, discoveries, what they write);
// stars lit together are joined by fine lines. Sophia's noticings sit on top
// ("lately you keep meeting the God of hope"), the journey shows how it has
// changed month by month, and a star opens to every moment it was lit.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { markRecapSeen, monthRecap, namedConstellations, seasonsTimeline, spanLabel, type MonthRecap } from '@/lib/constellation/story';
import { Maximize2, Minus, Plus, X } from 'lucide-react';
import { GROUP_LABEL, getStar, type Star } from '@/lib/constellation/stars';
import { momentsFor, setNotResonating, sky, type LightMoment } from '@/lib/constellation/light';
import { backfillConstellation } from '@/lib/constellation/backfill';
import { readingConsent, setReadingConsent } from '@/lib/constellation/notice';
import { getAllInsights } from '@/lib/insights';

const SOURCE_LABEL: Record<LightMoment['source'], string> = {
  reading: 'Read',
  plan: 'Reading plan',
  discovery: 'Discovery',
  study: 'Guided study',
  highlight: 'Highlighted',
  insight: 'Saved insight',
  portrait: 'Portraits of God',
  journal: 'Journal',
  chat: 'With Sophia',
  practice: 'Practice',
};

/** A field of tiny background stars (seeded, so it never jumps) */
function useDust(count: number) {
  return useMemo(() => {
    let seed = 91;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    // Spread wider than the sky itself, so zooming out shows more of the heavens, never an edge
    return Array.from({ length: count }, () => ({ x: -700 + rand() * 2400, y: -420 + rand() * 1440, r: rand() < 0.92 ? 0.35 + rand() * 0.5 : 0.9 + rand() * 0.6, o: 0.25 + rand() * 0.6, t: rand() < 0.15 }));
  }, [count]);
}

const monthName = (ym: string) => new Date(`${ym}-15T12:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export default function Constellation() {
  const navigate = useNavigate();
  const [version, setVersion] = useState(0);
  // The record so far (reading history, studies, insights…) counts from the start
  useEffect(() => {
    if (backfillConstellation()) setVersion(v => v + 1);
    const onLight = () => setVersion(v => v + 1);
    window.addEventListener('constellation:light', onLight);
    return () => window.removeEventListener('constellation:light', onLight);
  }, []);
  const s = useMemo(() => sky(), [version]); // eslint-disable-line react-hooks/exhaustive-deps
  // Groups of stars that keep lighting up together, and the seasons the months fold into
  const named = useMemo(() => namedConstellations(s.moments), [s]);
  const seasons = useMemo(() => seasonsTimeline(s.moments), [s]);
  // Hovering (or tapping) a named constellation lights it up on the sky
  const [focus, setFocus] = useState<{ id: string; sticky: boolean } | null>(null);
  const focused = named.find(c => c.id === focus?.id) ?? null;
  const focusSet = new Set(focused?.stars ?? []);
  const dust = useDust(2600);

  // ---- Zoom and pan: the scroll wheel (or the buttons) zooms toward the pointer; drag to move ----
  const [view, setView] = useState({ x: 0, y: 0, w: 1000 });
  const svgRef = useRef<SVGSVGElement>(null);
  const k = view.w / 1000;
  // From 4x in to 2.2x out (zoomed out, the sky sits in a wider field of stars)
  const MIN_W = 250;
  const MAX_W = 2200;
  const clampView = (v: { x: number; y: number; w: number }) => {
    const w = Math.min(MAX_W, Math.max(MIN_W, v.w));
    const h = w * 0.6;
    const [x0, x1] = [Math.min(0, 1000 - w), Math.max(0, 1000 - w)];
    const [y0, y1] = [Math.min(0, 600 - h), Math.max(0, 600 - h)];
    return { w, x: Math.min(x1, Math.max(x0, v.x)), y: Math.min(y1, Math.max(y0, v.y)) };
  };
  /** Zoom by a factor around a point in sky units (the middle when not given) */
  const zoomBy = (factor: number, at?: { x: number; y: number }) =>
    setView(v => {
      const p = at ?? { x: v.x + v.w / 2, y: v.y + (v.w * 0.6) / 2 };
      const w = Math.min(MAX_W, Math.max(MIN_W, v.w * factor));
      return clampView({ w, x: p.x - (p.x - v.x) * (w / v.w), y: p.y - (p.y - v.y) * (w / v.w) });
    });
  // Glide the sky to a view (for finding a named constellation)
  const glide = useRef(0);
  const glideTo = (to: { x: number; y: number; w: number }) => {
    cancelAnimationFrame(glide.current);
    const from = { ...viewRef.current };
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 600);
      const e = 1 - (1 - p) ** 3;
      setView({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e });
      if (p < 1) glide.current = requestAnimationFrame(step);
    };
    glide.current = requestAnimationFrame(step);
  };
  const viewRef = useRef(view);
  viewRef.current = view;
  const before = useRef<{ x: number; y: number; w: number } | null>(null);
  /** Fit these stars into the open sky to the right of the cards */
  const findStars = (ids: string[]) => {
    const pts = ids.map(getStar).filter((x): x is Star => !!x);
    if (!pts.length) return;
    const [minX, maxX] = [Math.min(...pts.map(p => p.x)), Math.max(...pts.map(p => p.x))];
    const [minY, maxY] = [Math.min(...pts.map(p => p.y)), Math.max(...pts.map(p => p.y))];
    const w = Math.min(MAX_W, Math.max(MIN_W, (maxX - minX + 80) / 0.48, (maxY - minY + 80) / (0.66 * 0.6)));
    if (!before.current) before.current = { ...viewRef.current };
    glideTo({ w, x: (minX + maxX) / 2 - 0.68 * w, y: (minY + maxY) / 2 - 0.5 * w * 0.6 });
  };
  const goBack = () => {
    if (before.current) glideTo(before.current);
    before.current = null;
  };
  const toSky = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const pt = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { x: pt.x, y: pt.y };
  };
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setHoverTip(null);
      const at = toSky(e.clientX, e.clientY);
      zoomBy(Math.exp(e.deltaY * 0.0015), at ?? undefined);
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    setHoverTip(null);
    const scale = svgRef.current?.getScreenCTM()?.a ?? 1;
    drag.current = { x: e.clientX, y: e.clientY, moved: true };
    setView(v => clampView({ ...v, x: v.x - dx / scale, y: v.y - dy / scale }));
  };
  const onPointerUp = () => {
    // Let a drag's release not count as a tap on a star
    window.setTimeout(() => (drag.current = null), 0);
  };
  const tapStar = (star: Star) => {
    if (drag.current?.moved) return;
    setSelected(star);
  };
  const [selected, setSelected] = useState<Star | null>(null);
  // The star under the pointer, and where its tooltip goes (in page pixels)
  const [hoverTip, setHoverTip] = useState<{ id: string; x: number; y: number } | null>(null);
  const hover = hoverTip?.id ?? null;
  const showTip = (id: string, el: Element) => {
    const r = el.getBoundingClientRect();
    setHoverTip({ id, x: r.left + r.width / 2, y: r.top });
  };
  // Opened on a month's recap (from Home's "What God showed you in November")
  const location = useLocation();
  const opened = location.state as { tab?: 'journey'; month?: string } | null;
  const [tab, setTab] = useState<'sky' | 'journey' | 'insights'>(() => opened?.tab ?? 'sky');
  const [openMonth, setOpenMonth] = useState<string | null>(() => opened?.month ?? null);
  useEffect(() => {
    if (opened?.month) markRecapSeen(opened.month);
  }, [opened?.month]);
  const [answered, setAnswered] = useState<Record<string, 'yes' | 'no'>>({});
  const [consent, setConsent] = useState(() => readingConsent());
  const lit = (id: string) => s.glow[id] ?? 0;
  const seasonSet = new Set(s.season);
  const empty = s.moments.length === 0;

  // Keyboard: the stars are one Tab stop; arrow keys move to the nearest star that way, Enter opens it
  const [starStop, setStarStop] = useState<string | null>(null);
  const firstStar = s.stars.find(st => lit(st.id) > 0.02) ?? s.stars[0];
  const stopId = starStop && s.stars.some(st => st.id === starStop) ? starStop : firstStar?.id;
  const starKey = (e: React.KeyboardEvent<SVGGElement>, star: Star) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelected(star);
      return;
    }
    const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    let next: Star | undefined;
    if (dir) {
      // The closest star in that direction (straight ahead counts for more than off to the side)
      let best = Infinity;
      for (const st of s.stars) {
        const dx = st.x - star.x;
        const dy = st.y - star.y;
        const ahead = dx * dir[0] + dy * dir[1];
        if (st.id === star.id || ahead <= 0) continue;
        const side = Math.abs(dx * dir[1] - dy * dir[0]);
        const score = ahead + side * 2.5;
        if (score < best) {
          best = score;
          next = st;
        }
      }
    } else if (e.key === 'Home') next = s.stars[0];
    else if (e.key === 'End') next = s.stars[s.stars.length - 1];
    else return;
    e.preventDefault();
    if (!next) return;
    setStarStop(next.id);
    (svgRef.current?.querySelector(`[data-star="${next.id}"]`) as SVGGElement | null)?.focus();
  };

  return (
    <div className="relative h-full overflow-hidden font-sans text-white">
      {/* Hover a star: its name and what it means (no labels on the sky itself) */}
      {hoverTip && (() => {
        const st = getStar(hoverTip.id);
        if (!st) return null;
        const g = lit(st.id);
        const metOn = s.met[st.id];
        const below = hoverTip.y < 190;
        return (
          <div
            role="tooltip"
            className="pointer-events-none fixed z-40 w-[260px] rounded-2xl border border-white/15 px-4 py-3 shadow-2xl"
            style={{ left: Math.min(Math.max(hoverTip.x, 140), window.innerWidth - 140), top: below ? hoverTip.y + 22 : hoverTip.y - 12, transform: `translate(-50%, ${below ? '0' : '-100%'})`, background: 'rgba(20,15,36,0.94)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
          >
            <p className="text-[11px] uppercase tracking-[0.16em] text-white/45">{GROUP_LABEL[st.group]}</p>
            <p className="mt-0.5 font-playfair text-[18px] leading-snug text-white">{st.name}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-white/75">{st.summary}</p>
            <p className="mt-1.5 text-[12px] text-[#c9b8ff]">{st.anchor}</p>
            <p className="mt-2 text-[12px] text-white/50">
              {metOn ? (g > 0.6 ? 'Shining brightly in your sky' : g > 0.15 ? 'Lit in your sky' : 'Met before, fading now') : 'Not met here yet'} · tap to open
            </p>
          </div>
        );
      })()}

      {/* A soft dark fade behind the words, so stars don't run into them */}
      <div aria-hidden className="pointer-events-none fixed inset-y-0 left-0 z-[1] w-[min(640px,90%)]" style={{ background: 'linear-gradient(90deg, rgba(11,8,22,0.92) 0%, rgba(11,8,22,0.75) 55%, rgba(11,8,22,0) 100%)' }} />

      {/* Over the sky: title, Sophia's noticings, and views */}
      <div className="pointer-events-none relative z-10 flex h-full flex-col p-6 sm:p-10">
        <div className="pointer-events-auto max-w-[320px]">
          <p className="text-[11px] uppercase tracking-[0.2em] text-white/55">Your constellation</p>
          <h1 className="mt-1 font-playfair text-[34px] leading-tight">How God has been meeting you</h1>
          <p className="mt-2 text-[14px] leading-relaxed text-white/65">
            Every star is something true of God. They shine as you meet Him in Scripture, in study, in prayer and in what you write, and the ones that keep appearing together connect.
          </p>
        </div>

        <div className="flex-1" />

        {/* Bottom left: the open view's card sits above the toggle */}
        <div className="pointer-events-none mt-6 flex min-h-0 flex-col items-start gap-3">
        {tab === 'sky' && (
          <div className="pointer-events-auto flex min-h-0 max-w-[320px] flex-col gap-3 overflow-y-auto">
            {/* Asked once: may Sophia read what they write, so the sky reflects it too? */}
            {consent === null && (
              <div className="rounded-2xl border border-[#c9b8ff]/30 bg-[#1a1330]/80 px-5 py-4 backdrop-blur-md">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#c9b8ff]">Let your sky reflect what you write?</p>
                <p className="mt-1 text-[14px] leading-relaxed text-white/85">
                  With your permission, Sophia reads what you write here (your journal, reflections and chats with it) for the ways of God it reaches toward, and those stars shine too. You can turn this off any time in Settings.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => { setReadingConsent('on'); setConsent('on'); }} className="rounded-full bg-white px-3.5 py-1.5 text-[13px] font-medium text-black">
                    Yes, let Sophia notice
                  </button>
                  <button type="button" onClick={() => { setReadingConsent('off'); setConsent('off'); }} className="rounded-full border border-white/25 px-3.5 py-1.5 text-[13px] text-white/80">
                    Not now
                  </button>
                </div>
              </div>
            )}
            {empty && (
              <div className="rounded-2xl border border-white/15 bg-[#140f24]/70 px-5 py-4 text-[14px] leading-relaxed text-white/80 backdrop-blur-md">
                Your sky fills as you meet God: read a chapter, study a passage, save what you notice, or write in your journal. Every one of these {s.stars.length} stars is waiting.
              </div>
            )}
            {s.noticings.map(n => {
              const key = `${n.kind}:${n.stars.join(',')}`;
              return (
                <div key={key} className="rounded-2xl border border-white/15 bg-[#140f24]/70 px-5 py-4 backdrop-blur-md">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-white/50">{n.kind === 'season' ? 'This season' : n.kind === 'shift' ? 'A shift' : 'A new star'}</p>
                  <p className="mt-1 text-[15px] leading-relaxed text-white">{n.text}</p>
                  {n.question && !answered[key] && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="mr-1 text-[13px] text-white/65">{n.question}</span>
                      <button type="button" onClick={() => setAnswered(a => ({ ...a, [key]: 'yes' }))} className="rounded-full bg-white px-3 py-1 text-[12px] font-medium text-black">
                        Yes, it is
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNotResonating(n.stars);
                          setAnswered(a => ({ ...a, [key]: 'no' }));
                          setVersion(v => v + 1);
                        }}
                        className="rounded-full border border-white/25 px-3 py-1 text-[12px] text-white/80"
                      >
                        Not really
                      </button>
                    </div>
                  )}
                  {answered[key] === 'yes' && (
                    <button
                      type="button"
                      onClick={() => navigate('/chat')}
                      className="mt-3 text-[13px] text-white/80 underline-offset-4 hover:text-white hover:underline"
                    >
                      Talk it over with Sophia →
                    </button>
                  )}
                  {answered[key] === 'no' && <p className="mt-2 text-[13px] text-white/55">Thanks. I’ll hold that more loosely.</p>}
                </div>
              );
            })}
            {named.length > 0 && (
              <div className="rounded-2xl border border-white/15 bg-[#140f24]/70 px-5 py-4 backdrop-blur-md">
                <p className="text-[11px] uppercase tracking-[0.16em] text-white/50">Your constellations</p>
                <p className="mt-1 text-[13px] leading-relaxed text-white/65">Stars that keep lighting up together. Hover one to light it up, or tap to find it in your sky.</p>
                <ul className="mt-2 flex flex-col">
                  {named.map(c => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onMouseEnter={() => setFocus(f => (f?.sticky ? f : { id: c.id, sticky: false }))}
                        onMouseLeave={() => setFocus(f => (f?.sticky ? f : null))}
                        onFocus={() => setFocus(f => (f?.sticky ? f : { id: c.id, sticky: false }))}
                        onBlur={() => setFocus(f => (f?.sticky ? f : null))}
                        onClick={() => {
                          if (focus?.id === c.id && focus.sticky) {
                            setFocus(null);
                            goBack();
                          } else {
                            setFocus({ id: c.id, sticky: true });
                            findStars(c.stars);
                          }
                        }}
                        aria-pressed={focus?.id === c.id && focus.sticky}
                        className={`-mx-2 w-[calc(100%+16px)] rounded-xl px-2 py-2 text-left transition-colors ${focus?.id === c.id ? 'bg-white/[0.08]' : 'hover:bg-white/[0.05]'}`}
                      >
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="font-playfair text-[17px] text-white">{c.name}</span>
                          <span className="shrink-0 text-[12px] text-[#c9b8ff]">{c.verse}</span>
                        </span>
                        <span className="mt-0.5 block text-[13px] leading-relaxed text-white/70">{c.line}</span>
                        <span className="mt-1 block text-[12px] text-white/45">
                          {c.stars.map(id => getStar(id)?.label).filter(Boolean).join(' · ')} · since {shortDate(c.since)}
                          {c.active ? '' : ' · quieter lately'}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {tab === 'journey' && (
          <div className="pointer-events-auto min-h-0 max-w-[560px] overflow-y-auto rounded-2xl border border-white/15 bg-[#140f24]/75 px-6 py-5 backdrop-blur-md">
            <p className="text-[15px] leading-relaxed text-white/85">How God has met you, month by month. Watch what changes, and what stays.</p>
            {/* The longer view: months led by the same star fold into one season */}
            {seasons.length > 1 && (
              <div className="mt-4">
                <p className="text-[11px] uppercase tracking-[0.16em] text-white/50">Your seasons</p>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-white">
                  {seasons.map((sp, i) => (
                    <span key={sp.from} className="flex items-center gap-2">
                      {i > 0 && <span className="text-white/35" aria-hidden>→</span>}
                      <span>
                        {getStar(sp.star)?.label} <span className="text-white/50">({spanLabel(sp)})</span>
                      </span>
                    </span>
                  ))}
                </p>
              </div>
            )}
            {s.journey.length === 0 ? (
              <p className="mt-4 text-[14px] text-white/60">As you spend time with God here, each month will show the ways He met you.</p>
            ) : (
              <ol className="mt-4 flex flex-col gap-4 border-l border-white/15 pl-5">
                {[...s.journey].reverse().map(m => (
                  <li key={m.month} className="relative">
                    <span className="absolute -left-[25px] top-1.5 size-2 rounded-full bg-white" />
                    <button
                      type="button"
                      onClick={() => setOpenMonth(o => (o === m.month ? null : m.month))}
                      aria-expanded={openMonth === m.month}
                      className="flex w-full items-baseline justify-between gap-3 text-left"
                    >
                      <span className="text-[12px] uppercase tracking-[0.14em] text-white/50">{monthName(m.month)}</span>
                      <span className="text-[12px] text-white/55 hover:text-white">{openMonth === m.month ? 'Close' : 'What God showed you'}</span>
                    </button>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {m.stars.map(id => {
                        const st = getStar(id);
                        return st ? (
                          <button key={id} type="button" onClick={() => setSelected(st)} className="rounded-full border border-white/20 bg-white/[0.06] px-3 py-1 text-[13px] text-white hover:bg-white/[0.12]">
                            {st.name}
                          </button>
                        ) : null;
                      })}
                    </div>
                    {openMonth === m.month && (() => {
                      const r = monthRecap(m.month, s.moments);
                      return r ? <Recap recap={r} onStar={setSelected} onGo={ref => { const p = parseRef(ref); if (p) navigate('/bible', { state: { initialReference: p } }); }} /> : null;
                    })()}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {tab === 'insights' && <SavedInsights />}
          <div className="pointer-events-auto inline-flex shrink-0 rounded-full border border-white/15 bg-[#140f24]/70 p-0.5 text-[13px] backdrop-blur" role="tablist">
            {(
              [
                ['sky', 'Sky'],
                ['journey', 'How it’s changed'],
                ['insights', 'Saved insights'],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`rounded-full px-3.5 py-1.5 transition-colors ${tab === id ? 'bg-white text-black' : 'text-white/75 hover:text-white'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* The sky fills the whole screen, behind the header too (it comes after the words and tabs, so Tab reaches them first) */}
      <div className="fixed inset-0 z-0" style={{ background: '#0b0816' }}>
      {/* Nebula: soft violet clouds drifting behind the stars */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-[10%] top-[5%] h-[55%] w-[55%] rounded-full opacity-60 blur-[90px]" style={{ background: 'radial-gradient(closest-side, #3a1d6e, transparent)' }} />
        <div className="absolute right-[-5%] top-[30%] h-[60%] w-[50%] rounded-full opacity-50 blur-[100px]" style={{ background: 'radial-gradient(closest-side, #4b2580, transparent)' }} />
        <div className="absolute bottom-[-10%] left-[25%] h-[50%] w-[60%] rounded-full opacity-45 blur-[110px]" style={{ background: 'radial-gradient(closest-side, #2b1a5c, transparent)' }} />
        <div className="absolute left-[40%] top-[10%] h-[30%] w-[30%] rounded-full opacity-30 blur-[80px]" style={{ background: 'radial-gradient(closest-side, #6a3a8f, transparent)' }} />
      </div>

      {/* The sky */}
      <svg
        ref={svgRef}
        viewBox={`${view.x} ${view.y} ${view.w} ${view.w * 0.6}`}
        preserveAspectRatio="xMidYMid slice"
        className={`absolute inset-0 h-full w-full touch-none ${view.w !== 1000 ? 'cursor-grab active:cursor-grabbing' : ''}`}
        role="group"
        aria-label="Your constellation: the ways God has been meeting you. Use the arrow keys to move between stars."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <defs>
          <filter id="star-glow" x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation={3.2 * k ** 0.55} />
          </filter>
        </defs>
        {dust.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r * k ** 0.7} fill="#fff" opacity={d.o} className={d.t ? 'constellation-twinkle' : undefined} style={d.t ? { animationDelay: `${(i % 9) * 0.7}s` } : undefined} />
        ))}
        {/* Lines between stars that lit up together */}
        {tab === 'sky' &&
          s.connections.map(c => {
            const a = getStar(c.a);
            const b = getStar(c.b);
            if (!a || !b) return null;
            const active = selected && (selected.id === c.a || selected.id === c.b);
            return <line key={`${c.a}-${c.b}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#fff" strokeWidth={(0.5 + c.strength * 0.9) * k ** 0.6} opacity={focused ? 0.06 : active ? 0.85 : 0.18 + c.strength * 0.45} />;
          })}
        {tab === 'sky' &&
          focused?.edges.map(([x, y]) => {
            const a = getStar(x);
            const b = getStar(y);
            return a && b ? <line key={`f-${x}-${y}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#e9dcff" strokeWidth={1.4 * k ** 0.6} opacity={0.9} /> : null;
          })}
        {/* The stars */}
        {s.stars.map(star => {
          const g = lit(star.id);
          const on = g > 0.02;
          // Zoomed in, stars grow a little (not as much as the sky), so the space between them opens up
          const inFocus = focusSet.has(star.id);
          const r = (inFocus ? Math.max(3.6, 1.8 + g * 3.4) : on ? 1.8 + g * 3.4 : 1.55) * k ** 0.55;
          const dim = focused && !inFocus ? 0.35 : 1;
          return (
            <g
              key={star.id}
              opacity={dim}
              className="constellation-star cursor-pointer outline-none"
              onMouseEnter={e => showTip(star.id, e.currentTarget)}
              onMouseLeave={() => setHoverTip(t => (t?.id === star.id ? null : t))}
              onFocus={e => (setStarStop(star.id), showTip(star.id, e.currentTarget))}
              onBlur={() => setHoverTip(null)}
              tabIndex={star.id === stopId ? 0 : -1}
              data-star={star.id}
              onClick={() => tapStar(star)}
              onKeyDown={e => starKey(e, star)}
              role="button"
              aria-label={`${star.name}${on ? '' : ' (not yet met)'}`}
            >
              <circle cx={star.x} cy={star.y} r={14 * k ** 0.7} fill="transparent" />
              {/* Keyboard focus ring */}
              <circle cx={star.x} cy={star.y} r={9 * k ** 0.7} fill="none" stroke="#e9dcff" strokeWidth={1.4 * k ** 0.6} className="constellation-focus" />
              {(on || inFocus) && <circle cx={star.x} cy={star.y} r={r * 2.6} fill="#e9dcff" opacity={0.25 + g * 0.45} filter="url(#star-glow)" className={seasonSet.has(star.id) ? 'constellation-pulse' : undefined} />}
              <circle cx={star.x} cy={star.y} r={r} fill={on ? '#ffffff' : '#c9c2e6'} opacity={on ? 0.75 + g * 0.25 : hover === star.id ? 0.95 : 0.55} />
            </g>
          );
        })}
      </svg>
      </div>

      {/* Zoom controls */}
      <div className="fixed bottom-28 right-6 z-30 flex flex-col overflow-hidden rounded-full border border-white/15 bg-[#140f24]/80 backdrop-blur-md">
        <button type="button" onClick={() => zoomBy(1 / 1.6)} aria-label="Zoom in" className="flex size-10 items-center justify-center text-white/80 hover:bg-white/10 hover:text-white">
          <Plus className="size-4" />
        </button>
        <button type="button" onClick={() => zoomBy(1.6)} disabled={view.w >= MAX_W} aria-label="Zoom out" className="flex size-10 items-center justify-center border-t border-white/10 text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-30">
          <Minus className="size-4" />
        </button>
        {view.w !== 1000 && (
          <button type="button" onClick={() => setView({ x: 0, y: 0, w: 1000 })} aria-label="See the whole sky" title="See the whole sky" className="flex size-10 items-center justify-center border-t border-white/10 text-white/80 hover:bg-white/10 hover:text-white">
            <Maximize2 className="size-4" />
          </button>
        )}
      </div>

      {/* A star, opened */}
      {selected && <StarPanel star={selected} glowLevel={lit(selected.id)} met={s.met[selected.id]} onClose={() => setSelected(null)} onGoTo={ref => navigate('/bible', { state: { initialReference: ref } })} />}

      <style>{`
        @keyframes constellation-twinkle { 0%, 100% { opacity: .15 } 50% { opacity: .9 } }
        .constellation-focus { opacity: 0 }
        .constellation-star:focus-visible .constellation-focus { opacity: .95 }
        .constellation-twinkle { animation: constellation-twinkle 4.5s ease-in-out infinite; }
        @keyframes constellation-pulse { 0%, 100% { opacity: .45 } 50% { opacity: .95 } }
        .constellation-pulse { animation: constellation-pulse 3.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .constellation-twinkle, .constellation-pulse { animation: none } }
      `}</style>
    </div>
  );
}

function parseRef(text: string) {
  const m = text.match(/^(.+?)\s+(\d+)(?::(\d+))?/);
  if (!m) return null;
  return { book: m[1] === 'Psalm' ? 'Psalms' : m[1], chapter: Number(m[2]), verse: m[3] ? Number(m[3]) : undefined };
}

function StarPanel({ star, glowLevel, met, onClose, onGoTo }: { star: Star; glowLevel: number; met?: string; onClose: () => void; onGoTo: (ref: { book: string; chapter: number; verse?: number }) => void }) {
  const moments = momentsFor(star.id).slice(0, 40);
  const anchor = parseRef(star.anchor);
  return (
    <aside className="absolute inset-y-0 right-0 z-20 flex w-full max-w-[400px] flex-col border-l border-white/10 bg-[#120d22]/90 backdrop-blur-xl" aria-label={star.name}>
      <div className="flex items-start justify-between gap-3 px-6 pt-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-white/50">{GROUP_LABEL[star.group]}</p>
          <h2 className="mt-1 font-playfair text-[26px] leading-tight">{star.name}</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="flex size-8 shrink-0 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white">
          <X className="size-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        <p className="mt-3 text-[15px] leading-relaxed text-white/85">{star.summary}</p>
        {anchor && (
          <button type="button" onClick={() => onGoTo(anchor)} className="mt-2 text-[13px] text-[#c9b8ff] underline-offset-4 hover:underline">
            {star.anchor} ↗
          </button>
        )}
        <p className="mt-5 text-[13px] text-white/55">
          {met ? `You first met Him this way on ${new Date(met).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}.` : 'You haven’t met Him this way here yet.'}
          {glowLevel > 0.6 ? ' This is one of the brightest stars in your sky right now.' : ''}
        </p>
        {moments.length > 0 && (
          <>
            <p className="mt-6 text-[11px] uppercase tracking-[0.16em] text-white/50">Where you’ve met Him</p>
            <ul className="mt-2 flex flex-col">
              {moments.map(m => (
                <li key={m.id} className="flex items-baseline justify-between gap-3 border-b border-white/[0.07] py-2.5 text-[14px]">
                  <span className="min-w-0">
                    <span className="text-white/90">{m.label}</span>
                    <span className="block text-[12px] text-white/45">{SOURCE_LABEL[m.source]}</span>
                  </span>
                  <span className="shrink-0 text-[12px] text-white/45">{shortDate(m.at)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </aside>
  );
}

function SavedInsights() {
  const insights = getAllInsights();
  return (
    <div className="pointer-events-auto min-h-0 max-w-[560px] overflow-y-auto rounded-2xl border border-white/15 bg-[#140f24]/75 px-6 py-5 backdrop-blur-md">
      {insights.length === 0 ? (
        <p className="text-[14px] text-white/65">Nothing saved yet. When something Sophia says helps, or a reflection on Home speaks to you, save it as an insight and it lands here (and lights its star).</p>
      ) : (
        <ul className="flex flex-col">
          {insights.map(i => (
            <li key={i.id} className="border-b border-white/[0.07] py-3 last:border-0">
              <p className="text-[15px] text-white">{i.title}</p>
              {i.content && <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-white/60">{i.content}</p>}
              <p className="mt-1 text-[12px] text-white/40">{new Date(i.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}{i.source?.reference ? ` · ${i.source.reference}` : ''}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** "What God showed you in November": the stars that led, what was new, the moment that stood out */
function Recap({ recap, onStar, onGo }: { recap: MonthRecap; onStar: (s: Star) => void; onGo: (ref: string) => void }) {
  const chip = (id: string) => {
    const st = getStar(id);
    return st ? (
      <button key={id} type="button" onClick={() => onStar(st)} className="rounded-full border border-white/20 px-2.5 py-0.5 text-[12px] text-white/85 hover:bg-white/[0.1]">
        {st.label}
      </button>
    ) : null;
  };
  const h = recap.highlight;
  return (
    <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3.5">
      <p className="font-playfair text-[17px] text-white">What God showed you in {recap.name}</p>
      <p className="mt-1 text-[13px] leading-relaxed text-white/70">
        {recap.days} {recap.days === 1 ? 'day' : 'days'} with Him here, most often as {names(recap.topStars)}.
      </p>
      {recap.newStars.length > 0 && (
        <>
          <p className="mt-3 text-[11px] uppercase tracking-[0.14em] text-white/45">New stars</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">{recap.newStars.slice(0, 8).map(chip)}</div>
        </>
      )}
      {recap.pairs.length > 0 && (
        <>
          <p className="mt-3 text-[11px] uppercase tracking-[0.14em] text-white/45">Came together</p>
          <p className="mt-1 text-[13px] text-white/80">{recap.pairs.map(([a, b]) => `${getStar(a)?.label} and ${getStar(b)?.label}`).join(' · ')}</p>
        </>
      )}
      {h && (
        <>
          <p className="mt-3 text-[11px] uppercase tracking-[0.14em] text-white/45">A moment that stood out</p>
          <p className="mt-1 text-[13px] text-white/80">
            {h.ref && parseRef(h.ref) ? (
              <button type="button" onClick={() => onGo(h.ref!)} className="underline-offset-4 hover:underline">{h.label}</button>
            ) : (
              h.label
            )}{' '}
            <span className="text-white/45">· {shortDate(h.at)} · {h.stars.map(id => getStar(id)?.label).filter(Boolean).join(', ')}</span>
          </p>
        </>
      )}
    </div>
  );
}

const names = (ids: string[]) => {
  const n = ids.map(id => getStar(id)?.name.replace(/^The /, 'the ') ?? id);
  return n.length < 3 ? n.join(' and ') : `${n.slice(0, -1).join(', ')}, and ${n[n.length - 1]}`;
};
