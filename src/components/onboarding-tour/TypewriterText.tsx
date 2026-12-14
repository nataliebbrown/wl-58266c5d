import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface TypewriterTextProps {
  text: string;
  /** Milliseconds between one line appearing and the next */
  lineDelay?: number;
  /** Kept for compatibility; lines are revealed by lineDelay */
  speed?: number;
  delay?: number;
  onComplete?: () => void;
  className?: string;
}

/** How long each line takes to fade and slide in */
const FADE_MS = 600;

/**
 * Reveals text one visual line at a time: each line (as it actually wraps on
 * screen) fades in and slides up slightly, after the one before it. Lines are measured from the rendered
 * words, so it works at any width and re-measures on resize.
 */
export function TypewriterText({ text, lineDelay = 550, delay = 0, onComplete, className }: TypewriterTextProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Words and the spaces between them; each word knows its index for the line lookup
  let wordIndex = -1;
  const tokens = text.split(/(\s+)/).filter(Boolean).map(t => (/^\s+$/.test(t) ? { t, w: -1 } : { t, w: ++wordIndex }));
  // Line index for each word token, measured after layout
  const [lineOf, setLineOf] = useState<number[]>([]);
  const [shown, setShown] = useState(-1);

  // Measure which line each word falls on
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const spans = Array.from(el.querySelectorAll<HTMLSpanElement>('[data-word]'));
      const tops: number[] = [];
      const lines = spans.map(s => {
        const top = s.offsetTop;
        let i = tops.findIndex(t => Math.abs(t - top) < 4);
        if (i === -1) {
          tops.push(top);
          i = tops.length - 1;
        }
        return i;
      });
      setLineOf(lines);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text]);

  const lineCount = lineOf.length ? Math.max(...lineOf) + 1 : 0;
  const visible = (word: number) => lineOf.length > 0 && (lineOf[word] ?? 0) <= shown;

  // Reveal the lines one after another
  useEffect(() => {
    if (!lineCount) return;
    setShown(-1);
    const timers: number[] = [];
    for (let i = 0; i < lineCount; i++) {
      timers.push(window.setTimeout(() => setShown(i), delay + i * lineDelay));
    }
    timers.push(window.setTimeout(() => onCompleteRef.current?.(), delay + (lineCount - 1) * lineDelay + FADE_MS));
    return () => timers.forEach(t => window.clearTimeout(t));
    // Re-runs only when the text or line count changes, not on every re-measure
  }, [text, lineCount, lineDelay, delay]);

  return (
    <span ref={containerRef} className={cn('inline', className)}>
      {tokens.map((tok, i) =>
        tok.w === -1 ? (
          tok.t
        ) : (
          <span
            key={i}
            data-word
            // inline-block so each word can slide; spaces between words still wrap normally
            className="inline-block transition-[opacity,transform] ease-out motion-reduce:transition-none motion-reduce:!transform-none"
            style={{
              opacity: visible(tok.w) ? 1 : 0,
              transform: visible(tok.w) ? 'translateY(0)' : 'translateY(8px)',
              transitionDuration: `${FADE_MS}ms`,
            }}
          >
            {tok.t}
          </span>
        )
      )}
    </span>
  );
}
