// ============ A plant in the garden, drawn ============
//
// One drawing for every practice's plant at every stage: a seed in its mound, a sprout, leaves, a
// bud, then its bloom (flowers, a spike of lavender, a head of wheat, a tree's canopy, fern fronds).
// Growth animates, and it sways a little, so the garden feels alive.

import { motion, useReducedMotion } from 'framer-motion';
import { PLANT_HEIGHT, type Plant } from '@/lib/today/garden';

const GROUND = 112;
const SOIL = '#4a3526';
const TRUNK = '#7a5a3a';

const pop = (delay: number) => ({
  initial: { scale: 0, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  transition: { delay, duration: 0.7, ease: [0.2, 0.9, 0.3, 1.2] as const },
});

/**
 * size: the height of the whole drawing (120 units) in pixels. crop: show only this many units
 * from the ground up (a row of young plants needn't be tall).
 */
export function PlantArt({ plant, stage, size = 120, title, crop = 120 }: { plant: Plant; stage: number; size?: number; title?: string; crop?: number }) {
  const reduce = useReducedMotion();
  const h = PLANT_HEIGHT[stage] ?? 0;
  const top = GROUND - h;
  const tree = plant.shape === 'tree' && stage >= 3;
  const fern = plant.shape === 'fern' && stage >= 2;
  const stem = `M40,${GROUND} Q${43},${GROUND - h / 2} 40,${top}`;
  // Leaf pairs up the stem
  const pairs = stage <= 1 || fern ? 0 : Math.min(stage, 3);
  const leafScale = 0.6 + stage * 0.12;

  return (
    <svg viewBox={`0 ${120 - crop} 80 ${crop}`} width={(size * 80) / 120} height={(size * crop) / 120} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} className="overflow-visible">
      {title && <title>{title}</title>}
      {/* The mound it grows from */}
      <ellipse cx="40" cy={GROUND + 1} rx="17" ry="5" fill={SOIL} />
      {stage === 0 && <motion.ellipse cx="40" cy={GROUND - 3} rx="3.2" ry="2.3" fill="#c9a46a" {...(reduce ? {} : pop(0.2))} />}

      {stage > 0 && (
        <motion.g
          style={{ transformBox: 'fill-box', originX: 0.5, originY: 1 }}
          animate={reduce ? undefined : { rotate: [-1.4, 1.4, -1.4] }}
          transition={{ duration: 5 + (plant.name.length % 3), repeat: Infinity, ease: 'easeInOut' }}
        >
          {/* Fern: fronds arch out from the base */}
          {fern ? (
            Array.from({ length: Math.min(stage + 1, 6) }, (_, i) => {
              const spread = (i - (Math.min(stage + 1, 6) - 1) / 2) * 13;
              const len = 26 + stage * 9 - Math.abs(spread) * 0.4;
              const d = `M40,${GROUND} Q${40 + spread * 0.6},${GROUND - len} ${40 + spread * 1.6},${GROUND - len * 0.7}`;
              return (
                <motion.path
                  key={i}
                  d={d}
                  fill="none"
                  stroke={plant.leaf}
                  strokeWidth={5}
                  strokeDasharray="2.5 1.6"
                  strokeLinecap="round"
                  initial={reduce ? undefined : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 0.15 * i, duration: 1.2 }}
                />
              );
            })
          ) : (
            <>
              {/* Stem, or a trunk once a tree is young */}
              <motion.path
                d={stem}
                fill="none"
                stroke={tree ? TRUNK : plant.leaf}
                strokeWidth={tree ? 3 + stage * 0.6 : 2.2}
                strokeLinecap="round"
                initial={reduce ? undefined : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, ease: 'easeOut' }}
              />
              {/* A sprout's first two leaves */}
              {stage === 1 && plant.shape !== 'fern' && (
                <>
                  <motion.ellipse cx="34" cy={top + 1} rx="6" ry="3" fill={plant.leaf} transform={`rotate(-25 34 ${top + 1})`} {...(reduce ? {} : pop(0.8))} />
                  <motion.ellipse cx="46" cy={top + 1} rx="6" ry="3" fill={plant.leaf} transform={`rotate(25 46 ${top + 1})`} {...(reduce ? {} : pop(0.95))} />
                </>
              )}
              {stage === 1 && plant.shape === 'fern' && (
                <motion.path d={`M40,${top} q6,-2 5,-7 q-1,-4 -5,-2`} fill="none" stroke={plant.leaf} strokeWidth={2.2} strokeLinecap="round" {...(reduce ? {} : pop(0.8))} />
              )}
              {/* Leaves in pairs */}
              {!tree &&
                Array.from({ length: pairs }, (_, i) => {
                  const y = GROUND - h * (0.3 + i * 0.22);
                  return (
                    <g key={i}>
                      <motion.ellipse cx={40 - 7 * leafScale} cy={y} rx={7 * leafScale} ry={3 * leafScale} fill={plant.leaf} transform={`rotate(-28 ${40 - 7 * leafScale} ${y})`} {...(reduce ? {} : pop(0.5 + i * 0.2))} />
                      <motion.ellipse cx={40 + 7 * leafScale} cy={y - 4} rx={7 * leafScale} ry={3 * leafScale} fill={plant.leaf} transform={`rotate(28 ${40 + 7 * leafScale} ${y - 4})`} {...(reduce ? {} : pop(0.6 + i * 0.2))} />
                    </g>
                  );
                })}
              {/* What it grows into */}
              {tree && <Canopy plant={plant} stage={stage} top={top} reduce={!!reduce} />}
              {!tree && stage === 4 && <Bud plant={plant} top={top} reduce={!!reduce} />}
              {!tree && stage === 5 && <Bloom plant={plant} top={top} reduce={!!reduce} />}
            </>
          )}
        </motion.g>
      )}
    </svg>
  );
}

function Canopy({ plant, stage, top, reduce }: { plant: Plant; stage: number; top: number; reduce: boolean }) {
  const r = 9 + stage * 2.4;
  const blobs = stage === 3 ? [[0, 0, 1]] : [[-0.6, 0.35, 0.8], [0.6, 0.35, 0.8], [0, -0.15, 1]];
  return (
    <g>
      {blobs.map(([dx, dy, s], i) => (
        <motion.circle key={i} cx={40 + dx * r} cy={top + dy * r} r={r * s} fill={plant.leaf} opacity={0.95} {...(reduce ? {} : pop(0.6 + i * 0.15))} />
      ))}
      {stage === 5 &&
        [[-8, 4], [6, -3], [10, 8], [-3, -9], [-11, -4]].map(([x, y], i) => (
          <motion.ellipse key={i} cx={40 + x} cy={top + y} rx={1.8} ry={2.4} fill={plant.bloom} {...(reduce ? {} : pop(1.1 + i * 0.1))} />
        ))}
    </g>
  );
}

function Bud({ plant, top, reduce }: { plant: Plant; top: number; reduce: boolean }) {
  if (plant.shape === 'grain') return <motion.ellipse cx="40" cy={top - 6} rx="3.4" ry="9" fill={plant.leaf} {...(reduce ? {} : pop(0.9))} />;
  if (plant.shape === 'spike')
    return (
      <g>
        {[0, 1, 2, 3].map(i => (
          <motion.ellipse key={i} cx={40 + (i % 2 ? 1.6 : -1.6)} cy={top - 2 - i * 4} rx="1.8" ry="2.4" fill={plant.leaf} {...(reduce ? {} : pop(0.8 + i * 0.1))} />
        ))}
      </g>
    );
  return (
    <g>
      <motion.ellipse cx="40" cy={top - 5} rx="4.2" ry="6.5" fill={plant.bloom} {...(reduce ? {} : pop(0.9))} />
      <path d={`M36,${top} Q40,${top - 7} 44,${top}`} fill={plant.leaf} />
    </g>
  );
}

function Bloom({ plant, top, reduce }: { plant: Plant; top: number; reduce: boolean }) {
  if (plant.shape === 'spike')
    return (
      <g>
        {Array.from({ length: 9 }, (_, i) => (
          <motion.ellipse key={i} cx={40 + (i % 2 ? 2.2 : -2.2)} cy={top - 1 - i * 3.2} rx="2.3" ry="3" fill={plant.bloom} {...(reduce ? {} : pop(0.8 + i * 0.07))} />
        ))}
      </g>
    );
  if (plant.shape === 'grain')
    return (
      <g>
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i}>
            <motion.ellipse cx={40 + (i % 2 ? 2.4 : -2.4)} cy={top - 2 - i * 3} rx="2" ry="3.4" fill={plant.bloom} transform={`rotate(${i % 2 ? 22 : -22} ${40 + (i % 2 ? 2.4 : -2.4)} ${top - 2 - i * 3})`} {...(reduce ? {} : pop(0.8 + i * 0.07))} />
            <line x1={40 + (i % 2 ? 3.5 : -3.5)} y1={top - 4 - i * 3} x2={40 + (i % 2 ? 7 : -7)} y2={top - 10 - i * 3} stroke={plant.bloom} strokeWidth="0.6" />
          </g>
        ))}
      </g>
    );
  // A flower: petals around a heart
  const n = plant.petals ?? 6;
  const big = n >= 10;
  const pr = big ? 7 : 7.5;
  return (
    <motion.g style={{ transformBox: 'fill-box', originX: 0.5, originY: 0.5 }} {...(reduce ? {} : pop(0.9))}>
      {Array.from({ length: n }, (_, i) => {
        const a = (360 / n) * i;
        return <ellipse key={i} cx="40" cy={top - 8 - pr / 2} rx={big ? 2.4 : 4.2} ry={pr / 1.4} fill={plant.bloom} transform={`rotate(${a} 40 ${top - 8})`} />;
      })}
      <circle cx="40" cy={top - 8} r={big ? 4.6 : 3} fill={plant.heart ?? '#e9c34a'} />
    </motion.g>
  );
}
