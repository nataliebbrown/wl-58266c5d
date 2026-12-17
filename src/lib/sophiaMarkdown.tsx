import type { ReactNode } from 'react';
import { parseReference } from '@/lib/bibleApi';
import { REF_RE, parseRef } from '@/components/journal/editor/refs';
import type { BibleReference } from '@/lib/bibleApi';

// ============ Sophia Markdown Renderer ============
// Shared renderer used by ChatMessage, DashboardSophiaPanel,
// CurriculumSophiaPanel, and any other component that displays
// Sophia's responses.

export interface SophiaMarkdownOptions {
  onPassageClick?: (ref: BibleReference, rawText: string) => void;
}

// Classify what a line represents
function lineType(line: string): 'empty' | 'heading' | 'bold-heading' | 'blockquote' | 'bullet' | 'numbered' | 'paragraph' {
  if (!line.trim()) return 'empty';
  const t = line.trim();
  if (/^#{2,3}\s+/.test(t)) return 'heading';
  if (/^\*\*[^*]+\*\*$/.test(t)) return 'bold-heading';
  if (/^>\s/.test(t)) return 'blockquote';
  if (/^[-•*]\s/.test(t)) return 'bullet';
  if (/^\d+[.)]\s/.test(t)) return 'numbered';
  return 'paragraph';
}

function renderInline(text: string, options?: SophiaMarkdownOptions): ReactNode[] {
  const parts: ReactNode[] = [];
  const regex = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    if (match[1]) {
      const parsedRef = options?.onPassageClick ? parseReference(match[1]) : null;
      if (parsedRef && options?.onPassageClick) {
        const handler = options.onPassageClick;
        const rawText = match[1];
        parts.push(
          <button
            key={match.index}
            type="button"
            onClick={(e) => { e.stopPropagation(); handler(parsedRef, rawText); }}
            className="font-semibold text-foreground underline decoration-wl-olive/40 dark:decoration-wl-olive-300/40 underline-offset-2 hover:decoration-wl-olive dark:hover:decoration-wl-olive-300 transition-colors cursor-pointer"
          >
            {rawText}
          </button>
        );
      } else {
        parts.push(<strong key={match.index} className="font-semibold text-foreground">{match[1]}</strong>);
      }
    } else if (match[2]) {
      parts.push(<em key={match.index} className="text-foreground/80">{match[2]}</em>);
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

/** The passages a reply cites (its bold references), in the order given, without repeats */
export function citedPassages(text: string): { ref: BibleReference; label: string }[] {
  const out: { ref: BibleReference; label: string }[] = [];
  const seen = new Set<string>();
  const add = (ref: BibleReference, label: string) => {
    const key = `${ref.book}:${ref.chapter}:${ref.verse ?? ''}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ ref, label });
  };
  for (const m of text.matchAll(/\*\*(.+?)\*\*/g)) {
    const ref = parseReference(m[1]);
    if (ref) {
      add(ref, m[1].trim());
      continue;
    }
    // A labeled one, e.g. "God as Shepherd: Psalm 23:1"
    for (const r of m[1].matchAll(new RegExp(REF_RE.source, 'g'))) {
      const p = parseRef(r[0]);
      if (p) add({ book: p.book, chapter: p.chapter, ...(p.verse ? { verse: p.verse } : {}) }, r[0]);
    }
  }
  return out;
}

export function renderSophiaMarkdown(text: string, options?: SophiaMarkdownOptions): ReactNode[] {
  const lines = text.split('\n');
  const nodes: ReactNode[] = [];
  let key = 0;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const type = lineType(line);

    if (type === 'empty') { i++; continue; }

    // Heading: ## or ###
    if (type === 'heading') {
      const match = line.trim().match(/^(#{2,3})\s+(.+)$/);
      if (match) {
        const level = match[1].length;
        nodes.push(level === 2
          ? <h3 key={key++} className="text-[15px] font-semibold mt-4 mb-1.5 first:mt-0">{renderInline(match[2], options)}</h3>
          : <h4 key={key++} className="text-sm font-semibold mt-3 mb-1 first:mt-0">{renderInline(match[2], options)}</h4>
        );
      }
      i++; continue;
    }

    // Standalone bold line → section heading
    if (type === 'bold-heading') {
      const headingText = line.trim().replace(/^\*\*|\*\*$/g, '');
      nodes.push(<h4 key={key++} className="text-sm font-semibold mt-3 mb-1 first:mt-0">{headingText}</h4>);
      i++; continue;
    }

    // Blockquote: collect consecutive > lines
    if (type === 'blockquote') {
      const quoteLines: string[] = [];
      while (i < lines.length && lineType(lines[i]) === 'blockquote') {
        quoteLines.push(lines[i].trim().replace(/^>\s*/, ''));
        i++;
      }
      nodes.push(
        <blockquote key={key++} className="border-l-2 border-hl-green/40 pl-3.5 my-2.5 italic text-sm leading-relaxed text-foreground/80">
          {renderInline(quoteLines.join(' '), options)}
        </blockquote>
      );
      continue;
    }

    // Bullet list: collect consecutive bullet lines
    if (type === 'bullet') {
      const items: string[] = [];
      while (i < lines.length && lineType(lines[i]) === 'bullet') {
        items.push(lines[i].trim().replace(/^[-•*]\s+/, ''));
        i++;
      }
      nodes.push(
        <ul key={key++} className="list-disc list-outside pl-5 my-2 space-y-1.5">
          {items.map((item, idx) => <li key={idx} className="text-sm leading-relaxed">{renderInline(item, options)}</li>)}
        </ul>
      );
      continue;
    }

    // Numbered list: collect consecutive numbered lines
    if (type === 'numbered') {
      const items: string[] = [];
      while (i < lines.length && lineType(lines[i]) === 'numbered') {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i++;
      }
      nodes.push(
        <ol key={key++} className="list-decimal list-outside pl-5 my-2 space-y-1.5">
          {items.map((item, idx) => <li key={idx} className="text-sm leading-relaxed">{renderInline(item, options)}</li>)}
        </ol>
      );
      continue;
    }

    // Paragraph: collect consecutive plain-text lines
    const paraLines: string[] = [];
    while (i < lines.length && lineType(lines[i]) === 'paragraph') {
      paraLines.push(lines[i].trim());
      i++;
    }
    nodes.push(
      <p key={key++} className="text-sm leading-relaxed mb-2.5 last:mb-0">
        {renderInline(paraLines.join(' '), options)}
      </p>
    );
  }

  return nodes;
}
