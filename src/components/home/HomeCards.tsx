import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useExperience } from '@/lib/experience';
import { markRecapSeen, recapToOffer } from '@/lib/constellation/story';
import { getStar } from '@/lib/constellation/stars';
import { firstMet, getMoments, noticings } from '@/lib/constellation/light';
import { BookIcon, ConstellationArt, Sparkle } from './homeIcons';
import { StepIntoMoment } from '@/components/timewalk/StepIntoMoment';
import { TYPE, type HomeTheme } from './homeTheme';

type T = { theme: HomeTheme };

// ============ Curriculum gauge ============

const ARC = 'M9.89922 115.2C110.099 -21.5996 210.299 -21.5996 310.499 115.2';

/** The arc's box in its own units (cropped to the curve, with room for the dot) */
const ARC_VIEW = { x: 0, y: 8, w: 320.4, h: 117 };
/** The arc never gets wider than this, and below MIN_ARC the card switches to a single progress row */
const MAX_ARC = 280;
const MIN_ARC = 170;

export function CurriculumGauge({ theme, title, percent, onClick, resume, onResume }: T & { title: string; percent: number; onClick: () => void; /** The lesson to pick up (when started) */ resume?: string | null; onResume: () => void }) {
  const pathRef = useRef<SVGPathElement>(null);
  const areaRef = useRef<HTMLSpanElement>(null);
  const [dot, setDot] = useState<{ x: number; y: number } | null>(null);
  // The arc takes whatever room the card has left, so the header and button always show
  const [arcW, setArcW] = useState(MAX_ARC);
  // A hard season: the path without the percentage
  const { gentle } = useExperience();
  const fraction = gentle ? 0 : Math.max(0, Math.min(1, percent / 100));
  const compact = arcW < MIN_ARC;

  useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const measure = () => setArcW(Math.floor(Math.min(el.clientWidth, MAX_ARC, (el.clientHeight * ARC_VIEW.w) / ARC_VIEW.h)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const path = pathRef.current;
    if (!path || typeof path.getTotalLength !== 'function') return;
    const pt = path.getPointAtLength(path.getTotalLength() * fraction);
    setDot({ x: pt.x, y: pt.y });
  }, [fraction, compact]);

  const p = theme.path;
  const arcH = (arcW * ARC_VIEW.h) / ARC_VIEW.w;
  // Where the arc's ends sit, from the top of its box
  const baseY = ((115.2 - ARC_VIEW.y) / ARC_VIEW.h) * arcH;
  return (
    <div
      role="link"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={e => {
        if (e.key === 'Enter') onClick();
      }}
      data-tour="curriculum-card"
      className="flex h-[340px] w-full cursor-pointer [.home-left_&]:h-auto [.home-left_&]:max-h-[360px] [.home-left_&]:min-h-[200px] [.home-left_&]:flex-[1_1_0] flex-col gap-4 overflow-hidden rounded-[27px] border p-5 text-left"
      style={{ background: theme.glass.bg, borderColor: theme.glass.border, color: theme.glass.text }}
      aria-label={percent > 0 ? `${title}, your learning path: ${percent}% complete` : `${title}, your learning path: start your first lesson`}
    >
      {/* Learning path */}
      <span className="flex w-full shrink-0 items-center gap-4">
        <span className="flex size-[52px] shrink-0 items-center justify-center rounded-full" style={{ background: p.badge }}>
          <BookIcon size={24} strokeWidth={1.65} color={p.icon} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={`truncate ${TYPE.lead}`} style={{ color: p.title }}>
            {title}
          </span>
          <span className={`truncate ${TYPE.body}`} style={{ color: p.sub }}>
            Your learning path
          </span>
        </span>
      </span>

      {/* Progress: an arc with the percentage inside it, or one row when the card is short */}
      <span ref={areaRef} className="relative flex min-h-0 w-full flex-1 items-center justify-center">
        {compact ? (
          <span className="flex w-full items-center gap-3">
            <span className="relative h-1 flex-1 overflow-hidden rounded-full" style={{ background: theme.gauge.track, opacity: 0.9 }}>
              <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.max(fraction * 100, 2)}%`, background: theme.gauge.fill }} />
            </span>
            {!gentle && <span className={`shrink-0 font-medium tabular-nums ${TYPE.bodyL}`}>{percent}%</span>}
          </span>
        ) : (
          <span className="relative block" style={{ width: arcW, height: arcH }}>
            <svg className="absolute inset-0" width={arcW} height={arcH} viewBox={`${ARC_VIEW.x} ${ARC_VIEW.y} ${ARC_VIEW.w} ${ARC_VIEW.h}`} fill="none" aria-hidden>
              <path ref={pathRef} d={ARC} stroke={theme.gauge.track} strokeOpacity="0.38" strokeWidth="1.8" />
              {fraction > 0 && <path d={ARC} pathLength={1} strokeDasharray={`${fraction} 1`} stroke={theme.gauge.fill} strokeWidth="3.6" strokeLinecap="round" />}
              {dot && <circle cx={dot.x} cy={dot.y} r="3.6" fill={theme.gauge.fill} />}
            </svg>
            {percent > 0 && !gentle && (
              <span
                className="absolute left-1/2 -translate-x-1/2 text-center leading-none tracking-[-0.04em] tabular-nums"
                style={{ fontSize: Math.round(arcH * 0.46), top: baseY - arcH * 0.46 }}
              >
                {percent}%
              </span>
            )}
          </span>
        )}
      </span>

      {/* Start, or pick up the lesson they were on */}
      <button
        type="button"
        onClick={e => {
          e.stopPropagation();
          onResume();
        }}
        className={`flex h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-[22px] px-5 font-medium transition-opacity hover:opacity-90 ${TYPE.body}`}
        style={{ background: theme.reading.cta, color: theme.reading.ctaText }}
      >
        <span className="truncate">{resume ? `Continue: ${resume}` : 'Start your first lesson'}</span>
        <span aria-hidden>↗</span>
      </button>
    </div>
  );
}


// ============ Today's reading ============

export interface TodayReading {
  day?: number;
  /** Today's plan day is finished (it stays today's until tomorrow) */
  done?: boolean;
  title: string;
  /** Today's chapters; left out when there's no reading plan */
  passages?: string;
  minutes?: number;
  /** One scripture per day: the verse shows only when there's no passage to read */
  verse?: { text: string; ref: string };
  /** Beginner view: replaces "Today's reading" */
  label?: string;
  /** Beginner view: a line under the title, and a button that opens the reading */
  invite?: string;
  cta?: string;
  /** Read today without a plan: what was read (in place of "Day N is ready tomorrow") */
  doneNote?: string;
}

export function TodaysReading({
  theme,
  reading,
  onStart,
  onStudy,
  after,
  echo,
  echoBefore,
  stepIn,
}: T & {
  /** Today's first chapter, for "Step into this moment" in TimeWalk */
  stepIn?: { book: string; chapter: number };
  reading: TodayReading;
  onStart: () => void;
  /** Open today's passage in Study (offered beside Read until it's read) */
  onStudy?: () => void;
  after?: { label: string; onClick: () => void }[];
  /** Once read: today's strongest link across the Bible, and the way to see where it reaches */
  echo?: { from: string; to: string; onOpen: () => void };
  /** Show the link before reading too (for those who love connections) */
  echoBefore?: boolean;
}) {
  const t = theme.today;
  const secondary = `h-11 rounded-[22px] border px-7 font-medium transition-colors hover:bg-white/10 ${TYPE.body}`;
  // A plan day not read yet: the way in is Read or Study (the title isn't a link)
  const unread = reading.day !== undefined && !reading.done;
  return (
    <section className="flex w-full flex-col items-center overflow-hidden rounded-[24px] px-[50px] text-center max-lg:px-0">
      {reading.day !== undefined && (
        <span className={`flex h-[30px] w-24 items-center justify-center rounded-[16px] border ${TYPE.label}`} style={{ background: t.pillBg, borderColor: t.pillBorder, color: t.text }}>
          Day {reading.day}
        </span>
      )}
      <span className="h-[23px]" />
      <p className={TYPE.label} style={{ color: t.text }}>
        {reading.label ? (reading.done ? `${reading.label}  ·  DONE` : reading.label) : reading.done ? 'TODAY’S READING  ·  DONE' : 'TODAY’S READING'}
      </p>
      <span className="h-2" />
      <h2 className={TYPE.display} style={{ color: t.text }}>
        {reading.title}
      </h2>
      {reading.invite && !reading.done && (
        <>
          <span className="h-1.5" />
          <p className={TYPE.bodyL} style={{ color: t.text }}>
            {reading.invite}
          </p>
        </>
      )}
      {reading.passages && (
        <>
          <span className="h-1.5" />
          <p className={`whitespace-pre-wrap font-medium ${TYPE.body}`} style={{ color: t.text }}>
            {reading.passages}
          </p>
          {stepIn && (
            <>
              <span className="h-2" />
              <StepIntoMoment book={stepIn.book} chapter={stepIn.chapter} className={`opacity-80 underline-offset-4 hover:underline hover:opacity-100 ${TYPE.small}`} style={{ color: t.text }} />
            </>
          )}
        </>
      )}
      {reading.verse && (
        <>
          <span className="h-3" />
          <p className={TYPE.bodyL} style={{ color: t.text }}>
            “{reading.verse.text}”
          </p>
          <span className="h-1" />
          <p className={TYPE.label} style={{ color: t.soft }}>
            {reading.verse.ref}
          </p>
        </>
      )}
      {echoBefore && !reading.done && (
        <>
          <span className="h-1" />
          {echo && (
            <button type="button" onClick={echo.onOpen} className={`group mt-2 inline-flex items-center gap-1.5 ${TYPE.small}`} style={{ color: t.text }}>
              <svg width="15" height="9" viewBox="0 0 15 9" fill="none" aria-hidden>
                <path d="M1 8.5A6.5 6.5 0 0 1 14 8.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                <circle cx="1.2" cy="8" r="1" fill="currentColor" />
                <circle cx="13.8" cy="8" r="1" fill="currentColor" />
              </svg>
              <span>
                {echo.from} connects to {echo.to}. <span className="underline decoration-1 underline-offset-4 opacity-90 group-hover:opacity-100">See where it goes</span>
              </span>
            </button>
          )}
        </>
      )}
      {reading.minutes !== undefined && !reading.done && (
        <>
          <span className="h-3.5" />
          <p className={`whitespace-pre ${TYPE.small}`} style={{ color: t.soft }}>{`Quick read  ·  ${reading.minutes} min`}</p>
        </>
      )}
      {/* Read today: a word of thanks, and where to take it next (the next day waits for tomorrow) */}
      {reading.done && (
        <>
          <span className="h-3.5" />
          <p className={TYPE.small} style={{ color: t.soft }}>
            {reading.doneNote ?? `You’ve read today’s passage. Day ${(reading.day ?? 0) + 1} is ready tomorrow.`}
          </p>
          {echo && (
            <button type="button" onClick={echo.onOpen} className={`group mt-2 inline-flex items-center gap-1.5 ${TYPE.small}`} style={{ color: t.text }}>
              <svg width="15" height="9" viewBox="0 0 15 9" fill="none" aria-hidden>
                <path d="M1 8.5A6.5 6.5 0 0 1 14 8.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                <circle cx="1.2" cy="8" r="1" fill="currentColor" />
                <circle cx="13.8" cy="8" r="1" fill="currentColor" />
              </svg>
              <span>
                {echo.from} connects to {echo.to}. <span className="underline decoration-1 underline-offset-4 opacity-90 group-hover:opacity-100">See where it goes</span>
              </span>
            </button>
          )}
          {after && after.length > 0 && (
            <>
              <span className="h-4" />
              <div className="flex flex-wrap justify-center gap-2">
                {after.map(a => (
                  <button
                    key={a.label}
                    type="button"
                    onClick={a.onClick}
                    className={secondary}
                    style={{ borderColor: t.pillBorder, background: t.pillBg, color: t.text }}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
      {(reading.cta || unread) && (
        <>
          <span className="h-6" />
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={onStart} className={`h-11 rounded-[22px] px-7 font-medium transition-opacity hover:opacity-90 ${TYPE.body}`} style={{ background: theme.reading.cta, color: theme.reading.ctaText }}>
              {reading.cta ?? 'Read it'}
            </button>
            {unread && onStudy && (
              <button type="button" onClick={onStudy} className={secondary} style={{ borderColor: t.pillBorder, background: t.pillBg, color: t.text }}>
                Study it
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

// ============ Card heading ============

export function CardHeading({ theme, icon, title, pill, gap = 15 }: T & { icon?: React.ReactNode; title: string; pill?: string; gap?: number }) {
  return (
    <div className="flex w-full flex-col" style={{ gap }}>
      <div className="flex w-full items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-[5px]">
          {icon}
          <h3 className={`min-w-0 flex-1 ${TYPE.heading}`} style={{ color: theme.card.title }}>
            {title}
          </h3>
        </div>
        {pill && (
          <span className={`flex h-[29px] shrink-0 items-center justify-center rounded-[14.5px] px-4 font-medium ${TYPE.small}`} style={{ background: theme.reading.pillBg, color: theme.reading.pillText }}>
            {pill}
          </span>
        )}
      </div>
      <span className="h-px w-full" style={{ background: theme.card.divider }} />
    </div>
  );
}

// ============ Continue reading ============

export interface ContinueInfo {
  reference: string;
  title: string;
  subtitle: string;
  progress: number;
  progressCaption: string;
  next?: string;
}

export function ContinueReading({ theme, info, onResume }: T & { info: ContinueInfo; onResume: () => void }) {
  const r = theme.reading;
  const { gentle } = useExperience();
  return (
    <section className="flex min-h-[325px] w-full flex-col gap-[26px] overflow-hidden rounded-[28px] border px-[30px] pb-7 pt-[30px] max-sm:px-5" style={{ background: r.bg, borderColor: theme.card.border }}>
      <CardHeading theme={theme} gap={19} icon={<BookIcon size={24} strokeWidth={1.55} color={r.icon} />} title="Continue Reading" pill={info.reference} />
      <div className="flex w-full flex-col gap-[26px]">
        <div className="flex flex-col gap-2 text-white">
          <p className={TYPE.title}>{info.title}</p>
          <p className={TYPE.bodyL}>{info.subtitle}</p>
        </div>
        {!gentle && (
          <div className="relative h-1 w-full overflow-hidden rounded-[2px]" style={{ background: r.track }} role="progressbar" aria-valuenow={Math.round(info.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="absolute inset-y-0 left-0 rounded-[2px]" style={{ width: `${info.progress * 100}%`, background: r.fill }} />
          </div>
        )}
      </div>
      <div className="flex w-full items-center gap-4 max-sm:flex-col max-sm:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-1 text-white">
          {!gentle && <p className={TYPE.body}>{info.progressCaption}</p>}
          {info.next && <p className={`${TYPE.body} opacity-80`}>Suggested next: {info.next}</p>}
        </div>
        <button type="button" onClick={onResume} className={`flex h-11 w-[177px] shrink-0 items-center justify-center whitespace-nowrap rounded-[22px] px-[26px] font-medium transition-opacity hover:opacity-90 ${TYPE.body}`} style={{ background: r.cta, color: r.ctaText }}>
          Resume reading ↗
        </button>
      </div>
    </section>
  );
}

// ============ A study left part-way ============

export function ContinueStudy({ theme, title, detail, onOpen }: T & { title: string; detail: string; onOpen: () => void }) {
  const r = theme.reading;
  return (
    <section className="flex w-full flex-col gap-5 overflow-hidden rounded-[28px] border px-[30px] pb-7 pt-[30px] max-sm:px-5" style={{ background: r.bg, borderColor: theme.card.border }}>
      <CardHeading theme={theme} gap={16} icon={<BookIcon size={24} strokeWidth={1.55} color={r.icon} />} title="Continue your study" />
      <div className="flex w-full items-center gap-4 max-sm:flex-col max-sm:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-1 text-white">
          <p className={TYPE.title}>{title}</p>
          <p className={`${TYPE.body} opacity-80`}>{detail}</p>
        </div>
        <button type="button" onClick={onOpen} className={`flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-[22px] px-[26px] font-medium transition-opacity hover:opacity-90 ${TYPE.body}`} style={{ background: r.cta, color: r.ctaText }}>
          Pick it up ↗
        </button>
      </div>
    </section>
  );
}

// ============ Constellation ============

export function Constellation({ theme, onExplore }: T & { onExplore: (state?: { tab: 'journey'; month: string }) => void }) {
  const c = theme.constellation;
  // Their sky: the stars God has lit for them, the connections, and what Sophia notices
  const [state, setState] = useState(() => readSky());
  useEffect(() => {
    const refresh = () => setState(readSky());
    window.addEventListener('constellation:light', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('constellation:light', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  const { notice, met, recap, latest } = state;
  return (
    <section data-tour="constellation-card" className="flex w-full flex-col gap-2.5 overflow-hidden rounded-[28px] border px-[30px] pb-5 pt-7 max-sm:px-5" style={{ background: c.bg, borderColor: theme.card.border }}>
      <CardHeading theme={theme} gap={16} icon={<Sparkle color={c.icon} />} title="Your Constellation" />
      <div className="flex w-full items-start gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-4 pt-3">
          <p className={TYPE.lead} style={{ color: theme.card.title }}>
            {notice ?? (met === 0 ? 'Your sky is waiting' : `You’ve met God ${met} way${met === 1 ? '' : 's'} so far`)}
          </p>
          <p className={TYPE.small} style={{ color: theme.portraits.desc }}>
            {met === 0 ? 'Every star is something true of God. They shine as you meet Him in Scripture, study and prayer.' : 'Every star is something true of God, shining as you meet Him.'}
          </p>
          {/* First week of the month: last month's recap, until they open or dismiss it */}
          {recap && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  markRecapSeen(recap.month);
                  onExplore({ tab: 'journey', month: recap.month });
                }}
                className={`whitespace-nowrap font-medium hover:underline ${TYPE.body}`}
                style={{ color: c.link }}
              >
                What God showed you in {recap.name} ↗
              </button>
              <button
                type="button"
                onClick={() => {
                  markRecapSeen(recap.month);
                  setState(readSky());
                }}
                className={`${TYPE.small} hover:underline`}
                style={{ color: theme.portraits.desc }}
              >
                Dismiss
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => onExplore()}
            className={`mt-1 flex h-11 items-center gap-1.5 self-start whitespace-nowrap rounded-[22px] px-6 font-medium transition-opacity hover:opacity-90 ${TYPE.body}`}
            style={{ background: theme.reading.cta, color: theme.reading.ctaText }}
          >
            Open your constellation <span aria-hidden>↗</span>
          </button>
        </div>
        {/* The star they met most recently: its name and where Scripture shows Him this way */}
        {latest && (
          <div className="flex w-[220px] shrink-0 flex-col items-start gap-1.5 pt-3 max-sm:hidden">
            <span className={`${TYPE.small} uppercase tracking-[0.14em]`} style={{ color: theme.portraits.desc }}>
              Latest star
            </span>
            <span className="flex items-center gap-2.5">
              <span className="size-2.5 shrink-0 rounded-full bg-white" style={{ boxShadow: `0 0 10px 3px ${c.glow}` }} aria-hidden />
              <span className="font-playfair text-[20px] leading-snug" style={{ color: theme.card.title }}>
                {latest.name}
              </span>
            </span>
            <span className={TYPE.small} style={{ color: theme.portraits.desc }}>
              {latest.summary} {latest.anchor}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

function readSky() {
  const moments = getMoments();
  const n = noticings(moments)[0];
  // Moments are kept newest first
  const latest = moments[0] ? getStar(moments[0].stars[0]) ?? null : null;
  return { notice: n?.text ?? null, met: Object.keys(firstMet(moments)).length, recap: recapToOffer(new Date(), moments), latest };
}
