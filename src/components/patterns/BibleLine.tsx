import { NT_START } from '@/lib/patterns/views';

const W = 1000;
const BASE = 62;

/**
 * The whole Bible as one line (Genesis to Revelation), with a thread's stops as dots.
 * Arcs join each stop to the next, drawn as far as `reached` (each one draws in as it's reached).
 */
export function BibleLine({
  positions,
  reached = positions.length - 1,
  active,
  compact = false,
  onSelect,
}: {
  /** 0..1 along the Bible, one per stop */
  positions: number[];
  /** Arcs are drawn up to this stop */
  reached?: number;
  /** The stop in view (highlighted) */
  active?: number;
  compact?: boolean;
  onSelect?: (i: number) => void;
}) {
  const x = (p: number) => 6 + p * (W - 12);
  const arcs = positions.slice(1).map((p, i) => {
    const x1 = x(positions[i]);
    const x2 = x(p);
    const rx = Math.max(Math.abs(x2 - x1) / 2, 6);
    const ry = Math.min(BASE - 8, rx * 0.45 + 6);
    const sweep = x2 >= x1 ? 1 : 0;
    // A stop next to the last one gets a small loop so the arc still reads
    const end = Math.abs(x2 - x1) < 4 ? x1 + 8 : x2;
    return `M${x1.toFixed(1)} ${BASE}A${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 ${sweep} ${end.toFixed(1)} ${BASE}`;
  });
  const nt = x(NT_START);

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${BASE + 14}`} className="h-auto w-full overflow-visible" aria-hidden>
        <style>{`@keyframes wl-line-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}`}</style>
        {/* The Bible: Old Testament, then New */}
        <line x1={x(0)} x2={nt - 3} y1={BASE} y2={BASE} className="stroke-foreground/25" strokeWidth={compact ? 3 : 4} strokeLinecap="round" />
        <line x1={nt + 3} x2={x(1)} y1={BASE} y2={BASE} className="stroke-foreground/40" strokeWidth={compact ? 3 : 4} strokeLinecap="round" />
        <g fill="none" className="stroke-foreground">
          {arcs.map((d, i) =>
            i < reached ? (
              <path
                key={i}
                d={d}
                pathLength={1}
                strokeWidth={compact ? 1.4 : 1.8}
                strokeOpacity={active !== undefined && i + 1 !== active ? 0.45 : 0.9}
                strokeDasharray="1"
                style={{ animation: 'wl-line-draw .9s ease-out both', transition: 'stroke-opacity .3s' }}
              />
            ) : null
          )}
        </g>
        {positions.map((p, i) => {
          const on = active === i;
          const lit = i <= reached;
          return (
            <g key={i} onClick={onSelect ? () => onSelect(i) : undefined} className={onSelect ? 'cursor-pointer' : undefined}>
              {on && <circle cx={x(p)} cy={BASE} r={11} className="fill-foreground/15" />}
              <circle cx={x(p)} cy={BASE} r={on ? 6 : compact ? 3.5 : 4.5} className={lit ? 'fill-foreground' : 'fill-foreground/30'} style={{ transition: 'r .3s' }} />
              {onSelect && <circle cx={x(p)} cy={BASE} r={14} fill="transparent" />}
            </g>
          );
        })}
      </svg>
      {!compact && (
        <div className="relative mt-1 h-4 text-[10px] uppercase tracking-[0.14em] text-foreground/40">
          <span className="absolute left-0">Genesis</span>
          <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${(nt / W) * 100}%` }}>
            Old | New
          </span>
          <span className="absolute right-0">Revelation</span>
        </div>
      )}
    </div>
  );
}
