import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Highlighter, MessageCircle, Copy, X, Wind, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  type HighlightColor,
  HIGHLIGHT_COLORS,
  saveHighlight,
  removeHighlight,
  getHighlightForVerse,
} from '@/lib/highlights';
import { toast } from 'sonner';
import type { BibleVerse } from '@/lib/bibleApi';

interface HighlightBarProps {
  book: string;
  chapter: number;
  selectedVerse: BibleVerse;
  /** The translation the verse is shown in ("ESV", or "BSB" when the reader falls back) */
  translation?: string;
  onClose: () => void;
  onAskSophia: (verse: BibleVerse) => void;
  /** When provided, shows a Meditate button that opens this verse in the Meditate tab */
  onMeditate?: (verse: BibleVerse) => void;
  /** When provided, shows a Discovery button: Sophia's deep dive on the passage around this verse */
  onDiscover?: (verse: BibleVerse) => void;
  onHighlightChange: () => void;
}

export function HighlightBar({
  book,
  chapter,
  selectedVerse,
  translation,
  onClose,
  onAskSophia,
  onMeditate,
  onDiscover,
  onHighlightChange,
}: HighlightBarProps) {
  const existing = getHighlightForVerse(book, chapter, selectedVerse.number);

  const handleHighlight = (color: HighlightColor) => {
    if (existing?.color === color) {
      removeHighlight(book, chapter, selectedVerse.number);
      toast.success('Highlight removed');
    } else {
      saveHighlight(book, chapter, selectedVerse.number, color);
      toast.success('Verse highlighted');
    }
    onHighlightChange();
  };

  const handleCopy = async () => {
    const text = verseCopyText(book, chapter, selectedVerse, translation);
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Verse copied');
      onClose();
    } catch {
      // The browser said no (no permission, or the page isn't focused)
      toast.error('Couldn’t copy the verse', { description: 'Your browser didn’t allow it. You can select the text and copy it yourself.' });
    }
  };

  // Escape puts the bar away
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const ref = `${book} ${chapter}:${selectedVerse.number}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.2 }}
      className="z-50"
      role="toolbar"
      aria-label={`Actions for ${ref}`}
    >
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-card/95 backdrop-blur-xl border border-border/50 shadow-lg">
        {/* Verse reference */}
        <span className="text-xs font-medium text-muted-foreground/70 mr-1">
          {book} {chapter}:{selectedVerse.number}
        </span>

        <div className="w-px h-6 bg-border/30" />

        {/* Highlight colors */}
        {(Object.entries(HIGHLIGHT_COLORS) as [HighlightColor, typeof HIGHLIGHT_COLORS[HighlightColor]][]).map(
          ([color, config]) => (
            <button
              key={color}
              onClick={() => handleHighlight(color)}
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-110 ${
                existing?.color === color ? 'ring-2 ring-offset-1 ring-foreground/30' : ''
              }`}
              style={{ backgroundColor: config.text }}
              title={config.label}
              aria-label={existing?.color === color ? `Remove ${config.label.toLowerCase()} highlight` : `Highlight ${config.label.toLowerCase()}`}
              aria-pressed={existing?.color === color}
            >
              {existing?.color === color && (
                <Highlighter className="w-3.5 h-3.5 text-white" aria-hidden />
              )}
            </button>
          )
        )}

        <div className="w-px h-6 bg-border/30" />

        {/* Ask Sophia */}
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-hl-green hover:text-hl-green hover:bg-hl-green/10"
          onClick={() => {
            onAskSophia(selectedVerse);
            onClose();
          }}
        >
          <MessageCircle className="w-4 h-4 mr-1" />
          <span className="text-xs">Ask Sophia</span>
        </Button>

        {/* Discovery: the reader turns into a deep dive on this passage */}
        {onDiscover && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-muted-foreground hover:text-foreground"
            onClick={() => {
              onDiscover(selectedVerse);
              onClose();
            }}
          >
            <Sparkles className="w-4 h-4 mr-1" />
            <span className="text-xs">Discovery</span>
          </Button>
        )}

        {/* Meditate */}
        {onMeditate && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-muted-foreground hover:text-foreground"
            onClick={() => {
              onMeditate(selectedVerse);
              onClose();
            }}
          >
            <Wind className="w-4 h-4 mr-1" />
            <span className="text-xs">Meditate</span>
          </Button>
        )}

        {/* Copy */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          onClick={handleCopy}
          aria-label={`Copy ${ref}`}
          title="Copy verse"
        >
          <Copy className="w-4 h-4" />
        </Button>

        {/* Close */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          onClick={onClose}
          aria-label="Close"
          title="Close (Esc)"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </motion.div>
  );
}

/** “For God so loved the world…” John 3:16 (BSB) */
export function verseCopyText(book: string, chapter: number, verse: BibleVerse, translation?: string): string {
  const name = book === 'Psalms' ? 'Psalm' : book;
  return `“${verse.text.trim()}” ${name} ${chapter}:${verse.number}${translation ? ` (${translation})` : ''}`;
}
