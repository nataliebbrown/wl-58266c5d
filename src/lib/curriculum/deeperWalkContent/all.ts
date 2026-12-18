// Every Deeper Walk lesson's content, by lesson id. The app loads this on demand (see ./index.ts);
// tests and the export scripts import it directly.
import type { LessonContent } from './types';
import { content as p1 } from './p1';
import { content as p2a } from './p2a';
import { content as p2b } from './p2b';
import { content as p2c } from './p2c';
import { content as p3 } from './p3';
import { content as p4a } from './p4a';
import { content as p4b } from './p4b';
import { content as p5 } from './p5';
import { content as p6 } from './p6';
import { content as p7 } from './p7';

export const DEEPER_WALK_CONTENT: Record<string, LessonContent> = { ...p1, ...p2a, ...p2b, ...p2c, ...p3, ...p4a, ...p4b, ...p5, ...p6, ...p7 };
