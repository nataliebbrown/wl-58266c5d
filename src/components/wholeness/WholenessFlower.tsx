// ============ The wholeness flower ============
//
// Their walk with God at the centre, the five areas as petals around it (root and branches).
// A petal glows when it's flourishing, softens when it's okay, and shows only its outline when it
// needs care. No numbers, no scores.

import { AREAS, LIVE_WHOLE, type AreaState } from '@/lib/wholeness/areas';
import type { WholenessCheck } from '@/lib/wholeness/weekly';

const FILL: Record<AreaState, number> = { flourishing: 0.9, okay: 0.45, care: 0.08 };

export function WholenessFlower({ check, size = 120, label = true }: { check: Pick<WholenessCheck, 'god' | 'areas' | 'focus'> | null; size?: number; label?: boolean }) {
  const c = 50;
  const petal = (i: number) => {
    const area = LIVE_WHOLE[i];
    const state = check?.areas[area];
    const angle = -90 + i * 72;
    const focus = check?.focus === area;
    return (
      <ellipse
        key={area}
        cx={c}
        cy={c - 29}
        rx={10.5}
        ry={16}
        transform={`rotate(${angle + 90} ${c} ${c})`}
        fill={AREAS[area].colour}
        fillOpacity={state ? FILL[state] : 0.05}
        stroke={AREAS[area].colour}
        strokeOpacity={state ? 0.85 : 0.35}
        strokeWidth={focus ? 2 : 1}
        strokeDasharray={state === 'care' || !state ? '2.5 2' : undefined}
      />
    );
  };
  const god = check?.god;
  const words = check
    ? [`Your walk with God: ${god ? god : 'not answered'}`, ...LIVE_WHOLE.map(a => `${AREAS[a].name}: ${check.areas[a] ?? 'not answered'}`)].join('. ')
    : 'No check-in yet';
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role={label ? 'img' : undefined} aria-label={label ? words : undefined} aria-hidden={label ? undefined : true}>
      {LIVE_WHOLE.map((_, i) => petal(i))}
      <circle
        cx={c}
        cy={c}
        r={11}
        fill={AREAS.god.colour}
        fillOpacity={god ? FILL[god] : 0.05}
        stroke={AREAS.god.colour}
        strokeOpacity={god ? 0.9 : 0.4}
        strokeWidth={check?.focus === 'god' ? 2 : 1}
        strokeDasharray={god === 'care' || !god ? '2.5 2' : undefined}
      />
    </svg>
  );
}
