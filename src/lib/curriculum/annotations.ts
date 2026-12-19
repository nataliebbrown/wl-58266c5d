// ============ Writing in the lesson, like a textbook ============
//
// Highlights (four highlighter colors), margin comments and sticky notes on a lesson's text.
// Each is kept with the words it marks and a little of the text either side, so it finds its place
// again even if the page is laid out differently. Kept on this device for now.

export type HighlightColour = 'yellow' | 'green' | 'blue' | 'pink';
export type AnnotationKind = 'highlight' | 'comment' | 'note';

export interface Annotation {
  id: string;
  lessonId: string;
  quote: string;
  /** Up to 40 characters before and after the quote, to tell repeated words apart */
  prefix: string;
  suffix: string;
  colour: HighlightColour;
  kind: AnnotationKind;
  /** The comment or the sticky note's words */
  text?: string;
  createdAt: string;
  updatedAt: string;
}

export const COLOURS: Record<HighlightColour, { name: string; mark: string; dark: string }> = {
  yellow: { name: 'Yellow', mark: 'rgba(250, 214, 92, 0.55)', dark: 'rgba(250, 214, 92, 0.32)' },
  green: { name: 'Green', mark: 'rgba(134, 214, 150, 0.5)', dark: 'rgba(134, 214, 150, 0.3)' },
  blue: { name: 'Blue', mark: 'rgba(120, 178, 245, 0.45)', dark: 'rgba(120, 178, 245, 0.3)' },
  pink: { name: 'Pink', mark: 'rgba(245, 150, 190, 0.45)', dark: 'rgba(245, 150, 190, 0.3)' },
};

const KEY = 'wl-lesson-annotations';
export const ANNOTATIONS_EVENT = 'lesson:annotations';

function readAll(): Annotation[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function writeAll(all: Annotation[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage full or unavailable */
  }
  window.dispatchEvent(new Event(ANNOTATIONS_EVENT));
}

export const annotationsFor = (lessonId: string): Annotation[] => readAll().filter(a => a.lessonId === lessonId);

/** Every lesson's notes in the text (the Journal gathers them) */
export const allAnnotations = (): Annotation[] => readAll();

export function addAnnotation(a: Omit<Annotation, 'id' | 'createdAt' | 'updatedAt'>): Annotation {
  const now = new Date().toISOString();
  const full: Annotation = { ...a, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
  writeAll([...readAll(), full]);
  return full;
}

export function updateAnnotation(id: string, patch: Partial<Pick<Annotation, 'colour' | 'kind' | 'text'>>) {
  writeAll(readAll().map(a => (a.id === id ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a)));
}

export function removeAnnotation(id: string) {
  writeAll(readAll().filter(a => a.id !== id));
}

/** How many characters two strings share, from the given end */
function shared(a: string, b: string, fromEnd: boolean): number {
  let n = 0;
  while (n < a.length && n < b.length && (fromEnd ? a[a.length - 1 - n] === b[b.length - 1 - n] : a[n] === b[n])) n++;
  return n;
}

/** Where the annotation's words are in the text (the occurrence whose surroundings match best), or null */
export function locate(text: string, a: Pick<Annotation, 'quote' | 'prefix' | 'suffix'>): { start: number; end: number } | null {
  if (!a.quote) return null;
  let best: { start: number; score: number } | null = null;
  for (let i = text.indexOf(a.quote); i !== -1; i = text.indexOf(a.quote, i + 1)) {
    const score = shared(text.slice(Math.max(0, i - a.prefix.length), i), a.prefix, true) + shared(text.slice(i + a.quote.length, i + a.quote.length + a.suffix.length), a.suffix, false);
    if (!best || score > best.score) best = { start: i, score };
  }
  return best ? { start: best.start, end: best.start + a.quote.length } : null;
}

/** The words around a selection, to find it again */
export function contextOf(text: string, start: number, end: number): { quote: string; prefix: string; suffix: string } {
  return { quote: text.slice(start, end), prefix: text.slice(Math.max(0, start - 40), start), suffix: text.slice(end, end + 40) };
}
