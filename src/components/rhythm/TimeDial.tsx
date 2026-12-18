// ============ One time, on the day's dial ============
//
// The rhythm clock's dial with a single handle: drag it (or use the arrow keys) to a time of day.

import { useRef } from 'react';
import { BookOpen, type LucideIcon } from 'lucide-react';
import { DAY_COLOURS, at, timeAt } from '@/lib/today/dayDial';
import { formatTime, snap } from '@/lib/today/rhythmTimes';

export function TimeDial({ value, onChange, size = 300, icon: Icon = BookOpen, label = 'Reading time' }: { value: number; onChange: (m: number) => void; size?: number; icon?: LucideIcon; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const ringW = Math.round(size * 0.15);
  const c = size / 2;
  const pos = at(value, c - ringW / 2, c);
  const fromPointer = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    onChange(snap(timeAt(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2))));
  };

  return (
    <div
      ref={ref}
      className="relative touch-none select-none"
      style={{ width: size, height: size }}
      onPointerDown={e => {
        dragging.current = true;
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        fromPointer(e);
      }}
      onPointerMove={e => dragging.current && fromPointer(e)}
      onPointerUp={() => (dragging.current = false)}
    >
      <div
        className="absolute inset-0 cursor-pointer rounded-full"
        style={{ background: DAY_COLOURS, WebkitMask: `radial-gradient(circle, transparent ${c - ringW}px, #000 ${c - ringW + 1}px)`, mask: `radial-gradient(circle, transparent ${c - ringW}px, #000 ${c - ringW + 1}px)` }}
      />
      <svg className="pointer-events-none absolute inset-0" width={size} height={size} aria-hidden>
        {[
          [0, 'MIDNIGHT'],
          [360, '6 AM'],
          [720, 'NOON'],
          [1080, '6 PM'],
        ].map(([m, l]) => {
          const p = at(m as number, c - ringW - 22, c);
          return (
            <text key={l} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" fill="rgba(255,255,255,0.5)" fontSize={11} letterSpacing="0.08em">
              {l}
            </text>
          );
        })}
      </svg>
      <div className="pointer-events-none absolute flex flex-col items-center justify-center rounded-full text-center" style={{ inset: ringW + 10 }}>
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/55">{label}</span>
        <span className="mt-1 font-playfair leading-none text-white" style={{ fontSize: Math.round(size * 0.11) }}>
          {formatTime(value)}
        </span>
      </div>
      <button
        type="button"
        className="absolute flex cursor-grab items-center justify-center rounded-full text-white outline-none focus-visible:ring-2 focus-visible:ring-white active:cursor-grabbing"
        style={{ width: 44, height: 44, left: pos.x - 22, top: pos.y - 22, background: 'rgba(14,18,40,0.88)', border: '2px solid #fff', boxShadow: '0 0 20px 4px rgba(255,255,255,0.35)' }}
        aria-label={`${label}: ${formatTime(value)}. Use the arrow keys to change`}
        onKeyDown={e => {
          const step = { ArrowRight: 15, ArrowUp: 60, ArrowLeft: -15, ArrowDown: -60 }[e.key];
          if (step) {
            e.preventDefault();
            onChange(snap(value + step));
          }
        }}
      >
        <Icon className="size-5" strokeWidth={1.75} />
      </button>
    </div>
  );
}
