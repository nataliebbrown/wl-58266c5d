import type { KeyboardEvent } from 'react';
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
  /**
   * Keyboard: whether this verse is the reader's one Tab stop (arrow keys move between verses).
   * Left out, every verse is its own Tab stop.
   */
  tabStop?: boolean;
  /** Keyboard focus landed on this verse (so it becomes the Tab stop) */
  onFocusVerse?: (verseNumber: number) => void;
}

/** Arrow keys, Home and End move between the verses on screen (one Tab stop for all of them) */
function moveVerseFocus(e: KeyboardEvent<HTMLElement>) {
  const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
  const edge = e.key === 'Home' ? 'first' : e.key === 'End' ? 'last' : null;
  if (!step && !edge) return false;
  const scope = e.currentTarget.closest('[data-chapter]')?.parentElement ?? document.body;
  const all = Array.from(scope.querySelectorAll<HTMLElement>('[data-verse-control]'));
  const i = all.indexOf(e.currentTarget);
  const next = edge === 'first' ? all[0] : edge === 'last' ? all[all.length - 1] : all[i + step];
  e.preventDefault();
  if (next) {
    next.focus();
    next.closest('[data-verse]')?.scrollIntoView({ block: 'nearest' });
  }
  return true;
}

export function VerseText({ verse, highlight, isSelected, isHighlighted, onSelect, isDropCap, marks, activeMark = null, onMarkToggle, dimmed, links, onLinks, tabStop, onFocusVerse }: VerseTextProps) {
  const bgStyle = highlight
    ? { backgroundColor: HIGHLIGHT_COLORS[highlight.color].bg }
    : isHighlighted
      ? { backgroundColor: 'rgba(57, 119, 196, 0.18)' }
      : isSelected
        ? { backgroundColor: 'rgba(57, 119, 196, 0.12)' }
        : {};

  // The verse number is the keyboard control (the words stay plain text, so screen readers read them as they are)
  const control = {
    role: 'button',
    tabIndex: tabStop === false ? -1 : 0,
    'aria-label': `Verse ${verse.number}`,
    'aria-pressed': isSelected || !!isHighlighted,
    'data-verse-control': '',
    onFocus: () => onFocusVerse?.(verse.number),
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect(verse.number);
      } else moveVerseFocus(e);
    },
  } as const;

  return (
    <span
      data-verse={verse.number}
      className={`inline cursor-pointer rounded-sm transition-[background-color,opacity,filter] duration-300 ${
        isHighlighted ? 'ring-1 ring-hl-green/40' : isSelected ? 'ring-1 ring-hl-green/30' : ''
      } ${dimmed ? 'opacity-[0.28] blur-[1.6px] hover:opacity-75 hover:blur-0 has-[:focus-visible]:opacity-100 has-[:focus-visible]:blur-0' : ''} has-[[data-verse-control]:focus-visible]:ring-2 has-[[data-verse-control]:focus-visible]:ring-[#3977C4]/70 dark:has-[[data-verse-control]:focus-visible]:ring-[#79A4D8]/70`}
      style={bgStyle}
      onClick={() => onSelect(verse.number)}
    >
      {isDropCap ? (
        <span {...control} className="bible-drop-cap font-scripture text-[#3977C4] dark:text-[#79A4D8] select-none outline-none">
          {verse.number}
        </span>
      ) : (
        // Verse numbers in blue: a deeper blue on light pages, a brighter one on dark (both WCAG AA, see VERSE_NUMBER_BLUE)
        <sup {...control} className="text-xs font-medium text-[#3977C4] dark:text-[#79A4D8] mr-1 select-none outline-none">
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
