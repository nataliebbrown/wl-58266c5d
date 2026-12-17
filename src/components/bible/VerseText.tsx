import { type VerseHighlight, HIGHLIGHT_COLORS } from '@/lib/highlights';
import type { BibleVerse } from '@/lib/bibleApi';
import type { PassageMark } from '@/lib/home/discoveries';
import { MarkedText, type MarkId } from '@/components/discovery/Annotations';

interface VerseTextProps {
  verse: BibleVerse;
  highlight?: VerseHighlight;
  isSelected: boolean;
  isHighlighted?: boolean;
  onSelect: (verseNumber: number) => void;
  isDropCap?: boolean;
  /** First discovery: phrases drawn on this verse */
  marks?: PassageMark[];
  activeMark?: MarkId | null;
  onMarkToggle?: (id: MarkId) => void;
  /** First discovery: verses around the passage fade and blur (clear on hover) */
  dimmed?: boolean;
  /** Study mode: this verse links strongly elsewhere (how many places); tapping the hint shows where */
  links?: number;
  onLinks?: () => void;
}

export function VerseText({ verse, highlight, isSelected, isHighlighted, onSelect, isDropCap, marks, activeMark = null, onMarkToggle, dimmed, links, onLinks }: VerseTextProps) {
  const bgStyle = highlight
    ? { backgroundColor: HIGHLIGHT_COLORS[highlight.color].bg }
    : isHighlighted
      ? { backgroundColor: 'rgba(57, 119, 196, 0.18)' }
      : isSelected
        ? { backgroundColor: 'rgba(57, 119, 196, 0.12)' }
        : {};

  return (
    <span
      data-verse={verse.number}
      className={`inline cursor-pointer rounded-sm transition-[background-color,opacity,filter] duration-300 ${
        isHighlighted ? 'ring-1 ring-hl-green/40' : isSelected ? 'ring-1 ring-hl-green/30' : ''
      } ${dimmed ? 'opacity-[0.28] blur-[1.6px] hover:opacity-75 hover:blur-0' : ''}`}
      style={bgStyle}
      onClick={() => onSelect(verse.number)}
    >
      {isDropCap ? (
        <span
          className="bible-drop-cap font-scripture text-[#3977C4] dark:text-[#79A4D8] select-none"
          aria-hidden="true"
        >
          {verse.number}
        </span>
      ) : (
        // Verse numbers in blue: a deeper blue on light pages, a brighter one on dark (both WCAG AA, see VERSE_NUMBER_BLUE)
        <sup className="text-xs font-medium text-[#3977C4] dark:text-[#79A4D8] mr-1 select-none">
          {verse.number}
        </sup>
      )}
      <span className="text-foreground/90">
        {marks?.length && onMarkToggle ? <MarkedText verse={verse.number} text={verse.text} marks={marks} active={activeMark} onToggle={onMarkToggle} /> : verse.text}
        {links && onLinks ? (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation(); // shows where it reaches, not the verse menu
              onLinks();
            }}
            title={`Connects to ${links} places across the Bible`}
            aria-label={`Verse ${verse.number} connects to ${links} places across the Bible`}
            className="ml-1 inline-flex -translate-y-[0.35em] items-center gap-0.5 rounded-full px-1 align-baseline font-sans text-[10px] leading-none text-[#3977C4]/70 transition-colors hover:bg-[#3977C4]/10 hover:text-[#3977C4] dark:text-[#79A4D8]/70 dark:hover:text-[#79A4D8]"
          >
            <svg width="11" height="7" viewBox="0 0 11 7" fill="none" aria-hidden>
              <path d="M1 6.5A4.5 4.5 0 0 1 10 6.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M3.5 6.5A2 2 0 0 1 7.5 6.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
            {links}
          </button>
        ) : null}{' '}
      </span>
    </span>
  );
}
