import { useLayoutEffect, useRef, useState } from 'react';
import { BookIcon, Check, Chevron, ConstellationArt, Sparkle } from './homeIcons';
import { SERIF, type HomeTheme } from './homeTheme';

type T = { theme: HomeTheme };

// ============ Learning path selector ============

export function LearningPathSelector({ theme, title, onClick }: T & { title: string; onClick: () => void }) {
  const p = theme.path;
  return (
    <button
      type="button"
      onClick={onClick}
      data-tour="curriculum-card"
      className="flex h-[72px] w-full shrink-0 items-center justify-center gap-4 rounded-[36px] border pl-2.5 pr-4 text-left"
      style={{ background: p.bg, borderColor: p.border, backdropFilter: p.blur }}
    >
      <span className="flex size-[52px] shrink-0 items-center justify-center rounded-full" style={{ background: p.badge }}>
        <BookIcon size={24} strokeWidth={1.65} color={p.icon} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center overflow-hidden leading-normal">
        <span className="truncate text-[18px] font-medium tracking-[-0.4px]" style={{ color: p.title }}>
          {title}
        </span>
        <span className="truncate text-[15px]" style={{ color: p.sub }}>
          Your learning path
        </span>
      </span>
      <Chevron color={p.chevron} />
    </button>
  );
}

// ============ Curriculum gauge ============

const ARC = 'M9.89922 115.2C110.099 -21.5996 210.299 -21.5996 310.499 115.2';

export function CurriculumGauge({ theme, percent, onClick }: T & { percent: number; onClick: () => void }) {
  const pathRef = useRef<SVGPathElement>(null);
  const [dot, setDot] = useState<{ x: number; y: number } | null>(null);
  const fraction = Math.max(0, Math.min(1, percent / 100));

  useLayoutEffect(() => {
    const path = pathRef.current;
    if (!path || typeof path.getTotalLength !== 'function') return;
    const pt = path.getPointAtLength(path.getTotalLength() * fraction);
    setDot({ x: pt.x, y: pt.y });
  }, [fraction]);

  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex h-[268px] min-h-[200px] w-full shrink flex-col items-center justify-end gap-1 overflow-hidden rounded-[27px] border pb-8"
      style={{ background: theme.glass.bg, borderColor: theme.glass.border, color: theme.glass.text }}
      aria-label={`Your curriculum: ${percent}% complete`}
    >
      <svg className="absolute left-1/2 top-[calc(50%-96px)] -translate-x-1/2" width="240" height="95.7" viewBox="0 0 320.4 127.8" fill="none" aria-hidden>
        <path ref={pathRef} d={ARC} stroke={theme.gauge.track} strokeOpacity="0.38" strokeWidth="1.8" />
        {fraction > 0 && <path d={ARC} pathLength={1} strokeDasharray={`${fraction} 1`} stroke={theme.gauge.fill} strokeWidth="3.6" strokeLinecap="round" />}
        {dot && <circle cx={dot.x} cy={dot.y} r="3.6" fill={theme.gauge.fill} />}
      </svg>
      <span className="text-center text-[64px] leading-none tracking-[-2.5px]">{percent}%</span>
      <span className={`${SERIF} text-center text-[22px] leading-[1.12] tracking-[-0.5px]`}>Your curriculum</span>
    </button>
  );
}

// ============ Daily rhythms ============

export interface RhythmItem {
  id: string;
  title: string;
  detail: string;
  done: boolean;
}

export function DailyRhythms({ theme, items, onToggle }: T & { items: RhythmItem[]; onToggle: (id: string) => void }) {
  const r = theme.rhythms;
  return (
    <section className="flex w-full flex-col gap-8 overflow-hidden rounded-[28px] border p-8 lg:min-h-0 lg:flex-1 lg:overflow-y-auto home-scroll" style={{ background: r.bg, borderColor: r.border }}>
      <div className="flex flex-col gap-1.5">
        <p className="text-[10px] font-semibold leading-[1.45] text-white">YOUR DAILY RHYTHMS</p>
        <h3 className={`${SERIF} text-[24px] leading-[1.13] tracking-[-0.65px]`} style={{ color: r.heading }}>
          A little room for God
        </h3>
      </div>
      <ul className="flex flex-col gap-2">
        {items.map(item => (
          <li key={item.id}>
            <button type="button" onClick={() => onToggle(item.id)} className="flex w-full items-start gap-3.5 text-left" aria-pressed={item.done}>
              <span
                className="flex size-[26px] shrink-0 items-center justify-center rounded-[8px] border"
                style={{ background: item.done ? r.boxOn : r.boxOff, borderColor: r.boxBorder }}
              >
                {item.done && <Check />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-px leading-[1.45] text-white">
                <span className="text-[13px] font-medium">{item.title}</span>
                <span className="text-[11px]">{item.detail}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ============ Today's reading ============

export interface TodayReading {
  day?: number;
  title: string;
  passages: string;
  minutes?: number;
  verse: { text: string; ref: string };
}

export function TodaysReading({ theme, reading, onStart, onStudy }: T & { reading: TodayReading; onStart: () => void; onStudy: () => void }) {
  const t = theme.today;
  return (
    <section className="flex w-full flex-col items-center overflow-hidden rounded-[24px] px-[50px] text-center max-lg:px-0" data-tour="scripture-card">
      {reading.day !== undefined && (
        <span className="flex h-[30px] w-24 items-center justify-center rounded-[16px] border text-[11px] font-semibold leading-[1.45]" style={{ background: t.pillBg, borderColor: t.pillBorder, color: t.text }}>
          Day {reading.day}
        </span>
      )}
      <span className="h-[23px]" />
      <p className="text-[10px] font-semibold leading-[1.45] tracking-[2px]" style={{ color: t.text }}>
        TODAY’S READING
      </p>
      <span className="h-2" />
      <h2 className={`${SERIF} text-[45px] leading-[1.13] tracking-[-0.65px] max-lg:text-[36px]`} style={{ color: t.text }}>
        {reading.title}
      </h2>
      <span className="h-1.5" />
      <p className="whitespace-pre-wrap text-[14px] font-medium leading-[1.45]" style={{ color: t.text }}>
        {reading.passages}
      </p>
      <span className="h-[11px]" />
      <p className="text-[13px] leading-[1.45]" style={{ color: t.soft }}>
        Your pace. His presence. No falling behind.
      </p>
      <span className="h-3" />
      <p className="text-[13px] leading-[1.45]" style={{ color: t.text }}>
        “{reading.verse.text}”
      </p>
      <span className="h-[3px]" />
      <p className="text-[10px] font-semibold uppercase leading-[1.45]" style={{ color: t.soft }}>
        {reading.verse.ref}
      </p>
      <span className="h-[5px]" />
      <span className="h-px w-full" style={{ background: t.rule }} />
      <span className="h-[9px]" />
      <div className="flex h-12 w-full items-center justify-center max-sm:h-auto max-sm:flex-col max-sm:gap-3">
        <div className="flex h-12 min-w-0 flex-1 items-center pl-[11px] max-sm:h-auto max-sm:pl-0">
          {reading.minutes !== undefined && (
            <p className="whitespace-pre text-[12px] leading-[1.45]" style={{ color: t.soft }}>{`Quick read  ·  ${reading.minutes} min`}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onStart}
          className="h-12 w-[168px] shrink-0 rounded-[24px] font-roboto text-[11px] font-black tracking-[1.7px] transition-opacity hover:opacity-90"
          style={{ background: t.button, color: t.buttonText }}
        >
          START READING
        </button>
        <div className="flex h-12 min-w-0 flex-1 items-center justify-end pr-2.5 max-sm:h-auto max-sm:pr-0">
          <button type="button" onClick={onStudy} className="whitespace-nowrap text-[13px] font-medium leading-[1.45] hover:underline" style={{ color: t.link }}>
            or choose a study method ↗
          </button>
        </div>
      </div>
    </section>
  );
}

// ============ Card heading ============

function CardHeading({ theme, icon, title, pill, gap = 15 }: T & { icon?: React.ReactNode; title: string; pill?: string; gap?: number }) {
  return (
    <div className="flex w-full flex-col" style={{ gap }}>
      <div className="flex w-full items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-[5px]">
          {icon}
          <h3 className={`${SERIF} min-w-0 flex-1 text-[30px] leading-normal max-lg:text-[26px]`} style={{ color: theme.card.title }}>
            {title}
          </h3>
        </div>
        {pill && (
          <span className="flex h-[29px] shrink-0 items-center justify-center rounded-[14.5px] px-4 text-[14px] font-medium" style={{ background: theme.reading.pillBg, color: theme.reading.pillText }}>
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
  return (
    <section className="flex min-h-[325px] w-full flex-col gap-[26px] overflow-hidden rounded-[28px] border px-[30px] pb-7 pt-[30px] max-sm:px-5" style={{ background: r.bg, borderColor: theme.card.border }}>
      <CardHeading theme={theme} gap={19} icon={<BookIcon size={24} strokeWidth={1.55} color={r.icon} />} title="Continue Reading" pill={info.reference} />
      <div className="flex w-full flex-col gap-[26px]">
        <div className="flex flex-col gap-2 leading-normal text-white">
          <p className={`${SERIF} text-[34px] max-lg:text-[28px]`}>{info.title}</p>
          <p className="text-[17px]">{info.subtitle}</p>
        </div>
        <div className="relative h-1 w-full overflow-hidden rounded-[2px]" style={{ background: r.track }} role="progressbar" aria-valuenow={Math.round(info.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="absolute inset-y-0 left-0 rounded-[2px]" style={{ width: `${info.progress * 100}%`, background: r.fill }} />
        </div>
      </div>
      <div className="flex w-full items-center gap-4 max-sm:flex-col max-sm:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-[7px] leading-normal text-white">
          <p className="text-[16px]">{info.progressCaption}</p>
          {info.next && <p className="text-[15px]">Suggested next: {info.next}</p>}
        </div>
        <button type="button" onClick={onResume} className="flex h-11 w-[177px] shrink-0 items-center justify-center whitespace-nowrap rounded-[22px] px-[26px] text-[14px] font-medium text-white transition-opacity hover:opacity-90" style={{ background: r.button }}>
          Resume reading ↗
        </button>
      </div>
    </section>
  );
}

// ============ Constellation ============

export function Constellation({ theme, count, label, onExplore }: T & { count: number; label: string; onExplore: () => void }) {
  const c = theme.constellation;
  return (
    <section className="flex w-full flex-col gap-2.5 overflow-hidden rounded-[28px] border px-[30px] pb-5 pt-7 max-sm:px-5" style={{ background: c.bg, borderColor: theme.card.border }}>
      <CardHeading theme={theme} gap={16} icon={<Sparkle color={c.icon} />} title="Your Constellation" />
      <div className="flex w-full items-start gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-5 pt-3">
          <p className="text-[23px] font-medium leading-normal" style={{ color: theme.card.title }}>
            {count === 0 ? 'Your first insight is waiting' : `${count} saved insight${count === 1 ? '' : 's'}`}
          </p>
          <button type="button" onClick={onExplore} className="self-start whitespace-nowrap text-[16px] font-medium leading-normal hover:underline" style={{ color: c.link }}>
            Explore your insights ↗
          </button>
        </div>
        <div className="max-sm:hidden">
          <ConstellationArt line={c.line} glow={c.glow} distant={c.distant} label={label} labelColor={c.label} />
        </div>
      </div>
    </section>
  );
}

// ============ Portraits of God ============

export function PortraitsOfGod({ theme, title, description, onClick }: T & { title: string; description: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[208px] w-full flex-col gap-[23px] overflow-hidden rounded-[28px] px-[30px] pb-[34px] pt-7 text-left max-sm:px-5"
      style={{ background: theme.portraits.bg }}
    >
      <CardHeading theme={theme} title="Portraits of God" />
      <div className="flex w-full flex-col gap-[13px] leading-normal">
        <p className="text-[23px] font-medium" style={{ color: theme.card.title }}>
          {title}
        </p>
        <p className="text-[17px]" style={{ color: theme.portraits.desc }}>
          {description}
        </p>
      </div>
    </button>
  );
}
