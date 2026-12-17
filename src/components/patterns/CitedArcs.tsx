import type { BibleReference } from '@/lib/bibleApi';
import { BIBLE_BOOKS } from '@/lib/bibleApi';
import { citedPassages } from '@/lib/sophiaMarkdown';
import { biblePosition } from '@/lib/patterns/views';
import { BibleLine } from './BibleLine';

const order = (r: BibleReference) => BIBLE_BOOKS.findIndex(b => b.name === r.book) * 1000 + r.chapter + (r.verse ?? 0) / 1000;

/**
 * Under a reply from Sophia that draws on passages across the Bible: where they sit, joined in
 * order from Genesis to Revelation. Shown when she cites at least three passages from two or more books.
 */
export function CitedArcs({ text, onOpen, compact = false }: { text: string; onOpen?: (ref: BibleReference) => void; compact?: boolean }) {
  const cited = citedPassages(text);
  if (cited.length < 3 || new Set(cited.map(c => c.ref.book)).size < 2) return null;
  const sorted = [...cited].sort((a, b) => order(a.ref) - order(b.ref));
  return (
    <div className="mt-3 rounded-2xl border px-3 pb-2.5 pt-2" style={{ borderColor: 'color-mix(in srgb, currentColor 14%, transparent)', background: 'color-mix(in srgb, currentColor 4%, transparent)' }}>
      <p className="text-[10px] font-medium uppercase tracking-[0.16em] opacity-55">Across the Bible · {sorted.length} passages</p>
      <div className="mt-1">
        <BibleLine ink="current" positions={sorted.map(c => biblePosition(c.ref))} compact={compact} onSelect={onOpen ? i => onOpen(sorted[i].ref) : undefined} />
      </div>
      <p className="mt-1 text-[11px] leading-snug opacity-60">{sorted.map(c => c.label).join(' → ')}</p>
    </div>
  );
}
