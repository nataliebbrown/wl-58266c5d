// ============ The journal's formatting bar (in the page header, like Notes on the Mac) ============
//
// Aa: text styles (heading, subheading, body, monostyled), bold / italic / underline / strikethrough,
// lists, block quote and highlight. Then a checklist, a table (with row and column controls while
// you're in one), a Bible verse, a prayer, and share.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Editor } from '@tiptap/react';
import { BookOpen, Check, Highlighter, List, ListChecks, ListOrdered, Quote, Share, Table2 } from 'lucide-react';
import { PrayingHands } from '@/components/icons/PrayingHands';
import { insertBlock } from './removable';
import { getExperience } from '@/lib/experience';

/** Re-render as the selection and marks change */
function useEditorTick(editor: Editor | null) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!editor) return;
    const on = () => setTick(t => t + 1);
    editor.on('transaction', on);
    return () => {
      editor.off('transaction', on);
    };
  }, [editor]);
}

/** A popover that closes on an outside click or Escape */
function Pop({ open, onClose, children, className = '' }: { open: boolean; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !ref.current?.parentElement?.contains(e.target as Node) && onClose();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('pointerdown', down);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('keydown', key);
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div ref={ref} className={`absolute left-0 top-full z-30 mt-2 rounded-2xl border border-foreground/10 bg-background p-2 shadow-2xl ${className}`}>
      {children}
    </div>
  );
}

const btn = (on = false) =>
  `flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-foreground/65 transition-colors hover:bg-foreground/[0.07] hover:text-foreground disabled:opacity-35 ${on ? 'bg-foreground/[0.09] text-foreground' : ''}`;

export function FormatToolbar({ editor, onVerse, shareText }: { editor: Editor; onVerse: () => void; shareText: () => { title: string; text: string } }) {
  useEditorTick(editor);
  const [menu, setMenu] = useState<'format' | 'table' | null>(null);
  const [copied, setCopied] = useState(false);
  const close = () => setMenu(null);
  const c = () => editor.chain().focus();
  const inTable = editor.isActive('table');

  const styles: { label: string; on: boolean; run: () => void; className: string }[] = [
    { label: 'Heading', on: editor.isActive('heading', { level: 2 }), run: () => c().setHeading({ level: 2 }).run(), className: 'font-playfair text-[19px]' },
    { label: 'Subheading', on: editor.isActive('heading', { level: 3 }), run: () => c().setHeading({ level: 3 }).run(), className: 'font-playfair text-[16px]' },
    { label: 'Body', on: editor.isActive('paragraph') && !editor.isActive('codeBlock'), run: () => c().setParagraph().run(), className: 'text-[14px]' },
    { label: 'Monostyled', on: editor.isActive('codeBlock'), run: () => c().toggleCodeBlock().run(), className: 'font-mono text-[13px]' },
  ];

  const share = async () => {
    const { title, text } = shareText();
    const body = `${title ? `${title}\n\n` : ''}${text}`.trim();
    try {
      if (navigator.share) await navigator.share({ title: title || 'Journal entry', text: body });
      else throw new Error('no share');
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      await navigator.clipboard?.writeText(body).catch(() => null);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    // Pressing a button never takes focus from the page, so you keep typing where you were
    <div className="flex items-center gap-2" role="toolbar" aria-label="Formatting" onMouseDown={e => e.preventDefault()}>
      <div className="relative flex items-center gap-0.5 rounded-full border border-foreground/10 bg-foreground/[0.02] p-0.5">
        {/* Aa: text styles and formatting */}
        <div className="relative">
          <button type="button" onClick={() => setMenu(m => (m === 'format' ? null : 'format'))} aria-expanded={menu === 'format'} aria-label="Text styles" title="Text styles" className={`${btn(menu === 'format')} font-sans text-[15px] tracking-tight`}>
            Aa
          </button>
          <Pop open={menu === 'format'} onClose={close} className="w-60">
            <div className="flex flex-col">
              {styles.map(s => (
                <button key={s.label} type="button" onClick={() => (s.run(), close())} className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-foreground/85 hover:bg-foreground/[0.06] ${s.className}`}>
                  <Check className={`size-3.5 shrink-0 ${s.on ? 'opacity-70' : 'opacity-0'}`} />
                  {s.label}
                </button>
              ))}
            </div>
            <div className="my-2 h-px bg-foreground/[0.08]" />
            <div className="grid grid-cols-4 gap-1">
              {[
                { k: 'bold', label: 'Bold', el: <span className="font-bold">B</span>, run: () => c().toggleBold().run() },
                { k: 'italic', label: 'Italic', el: <span className="font-serif italic">I</span>, run: () => c().toggleItalic().run() },
                { k: 'underline', label: 'Underline', el: <span className="underline">U</span>, run: () => c().toggleUnderline().run() },
                { k: 'strike', label: 'Strikethrough', el: <span className="line-through">S</span>, run: () => c().toggleStrike().run() },
              ].map(x => (
                <button key={x.k} type="button" onClick={x.run} aria-label={x.label} aria-pressed={editor.isActive(x.k)} title={x.label} className={`h-9 rounded-xl text-[15px] ${editor.isActive(x.k) ? 'bg-foreground/[0.1] text-foreground' : 'text-foreground/70 hover:bg-foreground/[0.06]'}`}>
                  {x.el}
                </button>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-4 gap-1">
              {[
                { k: 'bulletList', label: 'Bulleted list', icon: List, run: () => c().toggleBulletList().run() },
                { k: 'orderedList', label: 'Numbered list', icon: ListOrdered, run: () => c().toggleOrderedList().run() },
                { k: 'blockquote', label: 'Block quote', icon: Quote, run: () => c().toggleBlockquote().run() },
                { k: 'highlight', label: 'Highlight', icon: Highlighter, run: () => c().toggleHighlight().run() },
              ].map(x => (
                <button key={x.k} type="button" onClick={x.run} aria-label={x.label} aria-pressed={editor.isActive(x.k)} title={x.label} className={`flex h-9 items-center justify-center rounded-xl ${editor.isActive(x.k) ? 'bg-foreground/[0.1] text-foreground' : 'text-foreground/70 hover:bg-foreground/[0.06]'}`}>
                  <x.icon className="size-4" />
                </button>
              ))}
            </div>
          </Pop>
        </div>

        <button type="button" onClick={() => c().toggleTaskList().run()} aria-label="Checklist" aria-pressed={editor.isActive('taskList')} title="Checklist" className={btn(editor.isActive('taskList'))}>
          <ListChecks className="size-[18px]" />
        </button>

        {/* Table: insert one; inside one, add or remove rows and columns */}
        <div className="relative">
          <button
            type="button"
            onClick={() => (inTable ? setMenu(m => (m === 'table' ? null : 'table')) : c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}
            aria-label={inTable ? 'Table options' : 'Insert a table'}
            title={inTable ? 'Table options' : 'Table'}
            aria-expanded={inTable ? menu === 'table' : undefined}
            className={btn(inTable)}
          >
            <Table2 className="size-[18px]" />
          </button>
          <Pop open={menu === 'table' && inTable} onClose={close} className="w-52">
            {[
              ['Add row above', () => c().addRowBefore().run()],
              ['Add row below', () => c().addRowAfter().run()],
              ['Add column before', () => c().addColumnBefore().run()],
              ['Add column after', () => c().addColumnAfter().run()],
              ['Delete row', () => c().deleteRow().run()],
              ['Delete column', () => c().deleteColumn().run()],
              ['Delete table', () => (c().deleteTable().run(), close())],
            ].map(([label, run]) => (
              <button key={label as string} type="button" onClick={run as () => void} className={`block w-full rounded-xl px-2.5 py-1.5 text-left text-[13px] hover:bg-foreground/[0.06] ${(label as string).startsWith('Delete') ? 'text-red-600/80 dark:text-red-400/80' : 'text-foreground/80'}`}>
                {label as string}
              </button>
            ))}
          </Pop>
        </div>

        <button type="button" onClick={onVerse} aria-label="Insert a Bible verse" title="Bible verse" className={btn()}>
          <BookOpen className="size-[18px]" />
        </button>
        <button type="button" onClick={() => insertBlock(editor, { type: 'prayer', content: [{ type: 'paragraph' }] })} aria-label="Insert a prayer" title="Prayer" className={btn()}>
          <PrayingHands className="size-[18px]" />
        </button>
      </div>

      {/* Sharing is offered unless they study alone (src/lib/experience.ts) */}
      {getExperience().journal.share && (
      <div className="flex items-center rounded-full border border-foreground/10 bg-foreground/[0.02] p-0.5">
        <button type="button" onClick={share} aria-label="Share" title={copied ? 'Copied' : 'Share'} className={btn()}>
          {copied ? <Check className="size-[18px]" /> : <Share className="size-[18px]" />}
        </button>
      </div>
      )}
      {copied && <span className="text-[11px] text-foreground/50">Copied</span>}
    </div>
  );
}
