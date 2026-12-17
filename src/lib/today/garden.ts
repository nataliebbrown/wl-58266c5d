// ============ The rhythm garden ============
//
// Each practice is a plant. It grows with the days they've practiced it, never shrinks, and nothing
// wilts if they miss a day: the garden only remembers the days they came.

import { daysPracticedEver, getPractice } from './practices';
import { getActivities } from '@/lib/activityLog';

export type PlantShape = 'flower' | 'spike' | 'grain' | 'tree' | 'fern';

export interface Plant {
  /** What grows ("Lavender") */
  name: string;
  shape: PlantShape;
  /** Flowers, spikes, grain or fruit */
  bloom: string;
  /** Centre of a flower */
  heart?: string;
  /** Petals on a flower */
  petals?: number;
  leaf: string;
}

export const PLANTS: Record<string, Plant> = {
  scripture: { name: 'Olive', shape: 'tree', bloom: '#5f6b3a', leaf: '#8c9f62' },
  pray: { name: 'Lavender', shape: 'spike', bloom: '#9f8fdc', leaf: '#7f9a6a' },
  meditate: { name: 'Fern', shape: 'fern', bloom: '#7fae64', leaf: '#6f9c57' },
  study: { name: 'Oak', shape: 'tree', bloom: '#8a6a3c', leaf: '#6f9150' },
  gratitude: { name: 'Sunflower', shape: 'flower', bloom: '#f4c34a', heart: '#6b4423', petals: 14, leaf: '#7fa259' },
  examen: { name: 'Evening primrose', shape: 'flower', bloom: '#f5e88c', heart: '#e4c44d', petals: 5, leaf: '#7f9e63' },
  rest: { name: 'Chamomile', shape: 'flower', bloom: '#fffaf0', heart: '#f1c542', petals: 11, leaf: '#8aa86c' },
  serve: { name: 'Wheat', shape: 'grain', bloom: '#e3bd6c', leaf: '#a3ad6a' },
  fast: { name: 'Rosemary', shape: 'spike', bloom: '#8fb3dc', leaf: '#6d8f6a' },
  share: { name: 'Mustard', shape: 'flower', bloom: '#ecd34b', heart: '#d6b733', petals: 4, leaf: '#87a65c' },
};

export const plantFor = (practiceId: string): Plant => PLANTS[practiceId] ?? PLANTS.pray;

/** Growth stage from the days tended: 0 seed, 1 sprout, 2 seedling, 3 young, 4 budding, 5 in bloom */
export function stageFor(days: number): 0 | 1 | 2 | 3 | 4 | 5 {
  if (days <= 0) return 0;
  if (days === 1) return 1;
  if (days <= 3) return 2;
  if (days <= 7) return 3;
  if (days <= 14) return 4;
  return 5;
}

/** How a plant in their garden is doing: days tended and its stage */
export function growthOf(practiceId: string, events = getActivities()): { days: number; stage: 0 | 1 | 2 | 3 | 4 | 5 } {
  const p = getPractice(practiceId);
  const days = p ? daysPracticedEver(p, events) : 0;
  return { days, stage: stageFor(days) };
}

/** How tall the stem is at each stage, in the drawing's units (120 tall, ground at 112) */
export const PLANT_HEIGHT = [0, 16, 34, 54, 70, 80];

/** How much of the drawing (from the ground up, out of 120) a plant at this stage needs */
export const reachOf = (stage: number) => Math.min(120, (PLANT_HEIGHT[stage] ?? 0) + (stage >= 4 ? 36 : 16));

/** A few plain words for a stage, shown on hover (no numbers in a hard season) */
export const STAGE_WORDS = ['A seed, waiting', 'Just sprouted', 'Taking root', 'Growing', 'Budding', 'In bloom'] as const;
