// ============ The journal's writing surface ============
//
// Clean until you need it: select text for a small formatting bar, or type "/" for the
// insert menu (headings, lists, checklists, quotes, a prayer, a Bible verse, a divider).
// Scripture references and #tags are styled as you type. Saved as markdown.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Highlight from '@tiptap/extension-highlight';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { Markdown } from '@tiptap/markdown';
import { TableKit } from '@tiptap/extension-table';
import { createPortal } from 'react-dom';
import { NodeSelection } from '@tiptap/pm/state';
import { FormatToolbar } from './FormatToolbar';
import { Trash2, Bold, BookOpen, Heading2, Heading3, Highlighter, Italic, List, ListChecks, ListOrdered, Loader2, Minus, Quote, HandHeart, Strikethrough, Type } from 'lucide-react';
import { fetchPassage } from '@/lib/bibleApi';
import { Prayer, ScriptureAndTags, VerseQuote } from './blocks';
import { insertBlock, RemoveEmptyBlocks, removableAt, removableAtSelection, removeBlock, type Removable } from './removable';
import { parseRef } from './refs';
import { keyFromHref, linkHref, useJournalLinks } from './links';

/** Older entries were plain text: keep their line breaks as paragraphs */
export function fromPlainText(text: string) {
  return text
    .split('\n')
    .map(l => l.replace(/^(#{1,6}\s|>|\s*[-*+]\s|\s*\d+\.\s)/, m => `\\${m}`))
    .join('\n\n');
}

type SlashItem = { id: string; label: string; hint: string; icon: typeof Type; run: (e: Editor) => void };

const SLASH: SlashItem[] = [
  { id: 'text', label: 'Text', hint: 'Plain writing', icon: Type, run: e => e.chain().focus().setParagraph().run() },
  { id: 'h2', label: 'Heading', hint: 'A section title', icon: Heading2, run: e => e.chain().focus().setHeading({ level: 2 }).run() },
  { id: 'h3', label: 'Subheading', hint: 'A smaller title', icon: Heading3, run: e => e.chain().focus().setHeading({ level: 3 }).run() },
  { id: 'bullets', label: 'Bulleted list', hint: '• Points', icon: List, run: e => e.chain().focus().toggleBulletList().run() },
  { id: 'numbers', label: 'Numbered list', hint: '1. Steps', icon: ListOrdered, run: e => e.chain().focus().toggleOrderedList().run() },
  { id: 'checklist', label: 'Checklist', hint: 'Things to do or remember', icon: ListChecks, run: e => e.chain().focus().toggleTaskList().run() },
  { id: 'quote', label: 'Quote', hint: 'Set words apart', icon: Quote, run: e => e.chain().focus().toggleBlockquote().run() },
  {
    id: 'prayer',
    label: 'Prayer',
    hint: 'Mark it answered later',
    icon: HandHeart,
    run: e => insertBlock(e, { type: 'prayer', content: [{ type: 'paragraph' }] }),
  },
  { id: 'verse', label: 'Bible verse', hint: 'Quote a passage', icon: BookOpen, run: () => undefined },
  { id: 'divider', label: 'Divider', hint: 'A line between thoughts', icon: Minus, run: e => e.chain().focus().setHorizontalRule().run() },
];

export function RichEditor({
  value,
  onChange,
  placeholder = 'Start writing… (type “/” for more)',
  autoFocus,
  title,
  onEditor,
}: {
  value: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  /** The entry's title, for sharing */
  title?: string;
  /** The editor, once it's ready (to move the cursor into it, or add words) */
  onEditor?: (editor: Editor | null) => void;
}) {
  const navigate = useNavigate();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [slash, setSlash] = useState<{ x: number; y: number; from: number; query: string; index: number } | null>(null);
  const [verseAsk, setVerseAsk] = useState<{ x: number; y: number } | null>(null);
  const [bubble, setBubble] = useState<{ x: number; y: number } | null>(null);
  /** "[[": linking to another entry */
  const [linkAsk, setLinkAsk] = useState<{ x: number; y: number; from: number; query: string; index: number } | null>(null);
  const links = useJournalLinks();
  const changeRef = useRef(onChange);
  changeRef.current = onChange;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: false, linkOnPaste: false, isAllowedUri: () => true } }),
      Placeholder.configure({ placeholder }),
      Highlight.configure({ multicolor: false }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TableKit.configure({ table: { resizable: false } }),
      Prayer,
      VerseQuote,
      ScriptureAndTags,
      RemoveEmptyBlocks,
      Markdown,
    ],
    content: value,
    contentType: 'markdown',
    autofocus: autoFocus ? 'end' : false,
    editorProps: { attributes: { class: 'wl-journal-prose outline-none', 'aria-label': 'Entry' } },
    onUpdate: ({ editor: e }) => {
      changeRef.current(e.getMarkdown());
      // The "/" menu: a slash typed at the start of a line, or after a space
      const { from, empty } = e.state.selection;
      if (!empty) return setSlash(null);
      const before = e.state.doc.textBetween(Math.max(0, from - 30), from, '\n', '\n');
      const lm = e.state.doc.textBetween(Math.max(0, from - 45), from, '\n', '\n').match(/\[\[([^\]\n]{0,40})$/);
      if (lm) {
        const at = from - lm[1].length - 2;
        const c = e.view.coordsAtPos(at);
        const box = wrapRef.current!.getBoundingClientRect();
        setLinkAsk(s => ({ x: c.left - box.left, y: c.bottom - box.top + 6, from: at, query: lm[1].toLowerCase(), index: s && s.from === at ? s.index : 0 }));
      } else setLinkAsk(null);
      const m = before.match(/(?:^|\s)\/([a-z ]{0,20})$/i);
      if (m) {
        const at = from - m[1].length - 1;
        const c = e.view.coordsAtPos(at);
        const box = wrapRef.current!.getBoundingClientRect();
        setSlash(s => ({ x: c.left - box.left, y: c.bottom - box.top + 6, from: at, query: m[1].toLowerCase(), index: s && s.from === at ? Math.min(s.index, 9) : 0 }));
      } else setSlash(null);
    },
    onSelectionUpdate: ({ editor: e }) => {
      const { from, to, empty } = e.state.selection;
      if (empty || !wrapRef.current) return setBubble(null);
      const a = e.view.coordsAtPos(from);
      const b = e.view.coordsAtPos(to);
      const box = wrapRef.current.getBoundingClientRect();
      setBubble({ x: (Math.min(a.left, b.left) + Math.max(a.right, b.right)) / 2 - box.left, y: Math.min(a.top, b.top) - box.top - 8 });
    },
    onBlur: () => window.setTimeout(() => setBubble(null), 150),
  });

  const onEditorRef = useRef(onEditor);
  onEditorRef.current = onEditor;
  useEffect(() => {
    onEditorRef.current?.(editor ?? null);
    return () => onEditorRef.current?.(null);
  }, [editor]);

  const items = slash ? SLASH.filter(i => !slash.query || i.label.toLowerCase().includes(slash.query) || i.id.includes(slash.query)) : [];

  const choose = useCallback(
    (item: SlashItem) => {
      if (!editor || !slash) return;
      // Remove the "/query" text, then run the item
      editor.chain().focus().deleteRange({ from: slash.from, to: editor.state.selection.from }).run();
      if (item.id === 'verse') setVerseAsk({ x: slash.x, y: slash.y });
      else item.run(editor);
      setSlash(null);
    },
    [editor, slash]
  );

  const linkMatches = linkAsk ? links.entries.filter(x => x.title.toLowerCase().includes(linkAsk.query)).slice(0, 8) : [];
  const chooseLink = useCallback(
    (entry: { key: string; title: string }) => {
      if (!editor || !linkAsk) return;
      editor
        .chain()
        .focus()
        .deleteRange({ from: linkAsk.from, to: editor.state.selection.from })
        .insertContent([{ type: 'text', text: entry.title, marks: [{ type: 'link', attrs: { href: linkHref(entry.key) } }] }, { type: 'text', text: ' ' }])
        .run();
      setLinkAsk(null);
    },
    [editor, linkAsk]
  );
  useEffect(() => {
    if (!linkAsk) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') setLinkAsk(s => s && { ...s, index: (s.index + 1) % Math.max(1, linkMatches.length) });
      else if (e.key === 'ArrowUp') setLinkAsk(s => s && { ...s, index: (s.index - 1 + linkMatches.length) % Math.max(1, linkMatches.length) });
      else if (e.key === 'Enter' && linkMatches[linkAsk.index]) chooseLink(linkMatches[linkAsk.index]);
      else if (e.key === 'Escape') setLinkAsk(null);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [linkAsk, linkMatches, chooseLink]);

  // Keyboard in the "/" menu
  useEffect(() => {
    if (!slash) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') setSlash(s => s && { ...s, index: (s.index + 1) % Math.max(1, items.length) });
      else if (e.key === 'ArrowUp') setSlash(s => s && { ...s, index: (s.index - 1 + items.length) % Math.max(1, items.length) });
      else if (e.key === 'Enter' && items[slash.index]) choose(items[slash.index]);
      else if (e.key === 'Escape') setSlash(null);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [slash, items, choose]);

  // Opening a passage from a reference or a verse quote
  const onClick = (e: React.MouseEvent) => {
    // A link to another entry
    const a = (e.target as HTMLElement).closest('a');
    const linked = keyFromHref(a?.getAttribute('href') ?? null);
    if (linked) {
      e.preventDefault();
      links.open(linked);
      return;
    }
    const el = (e.target as HTMLElement).closest('[data-open-ref]');
    if (!el) return;
    e.preventDefault();
    const r = parseRef(el.getAttribute('data-open-ref') ?? '');
    if (r) navigate('/bible', { state: { initialReference: { book: r.book, chapter: r.chapter, verse: r.verse } } });
  };

  // The formatting bar lives in the page's header (a slot the page leaves for it)
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById('journal-toolbar-slot')), []);

  // ---- Remove: the element under the pointer, or else the one the cursor is in ----
  const [hovered, setHovered] = useState<Removable | null>(null);
  const [current, setCurrent] = useState<Removable | null>(null);
  const overButton = useRef(false);
  useEffect(() => {
    if (!editor) return;
    const sync = () => setCurrent(editor.isFocused || editor.state.selection instanceof NodeSelection ? removableAtSelection(editor) : null);
    editor.on('selectionUpdate', sync);
    editor.on('update', sync);
    editor.on('focus', sync);
    return () => {
      editor.off('selectionUpdate', sync);
      editor.off('update', sync);
      editor.off('focus', sync);
    };
  }, [editor]);
  const onPointer = (e: React.MouseEvent) => {
    if (!editor || overButton.current) return;
    const r = removableAt(editor, e.target as Element);
    setHovered(h => (h?.pos === r?.pos && h?.node === r?.node ? h : r));
  };
  const target = hovered ?? current;
  const targetBox = (() => {
    if (!target || !wrapRef.current || !target.dom.isConnected) return null;
    const a = target.dom.getBoundingClientRect();
    const box = wrapRef.current.getBoundingClientRect();
    const thin = a.height < 24;
    // In the margin beside it when there's room (never over its words); otherwise just above its corner
    const room = window.innerWidth - a.right > 40;
    if (room) return { left: a.right - box.left + 36, top: thin ? a.top - box.top + a.height / 2 - 14 : a.top - box.top };
    return { left: a.right - box.left, top: a.top - box.top - 32 };
  })();
  const titleRef = useRef(title);
  titleRef.current = title;

  return (
    <div ref={wrapRef} className="relative" onClick={onClick} onMouseMove={onPointer} onMouseLeave={() => !overButton.current && setHovered(null)}>
      {editor &&
        slot &&
        createPortal(
          <FormatToolbar editor={editor} onVerse={() => setVerseAsk({ x: 0, y: 0 })} shareText={() => ({ title: titleRef.current ?? '', text: editor.getMarkdown() })} />,
          slot
        )}
      <EditorContent editor={editor} />

      {/* Remove the element (table, prayer, verse, divider, quote, code, checklist) */}
      {editor && editor.isEditable && target && targetBox && (
        <button
          type="button"
          onMouseDown={e => e.preventDefault()}
          onMouseEnter={() => (overButton.current = true)}
          onMouseLeave={() => (overButton.current = false)}
          onClick={() => {
            removeBlock(editor, target);
            overButton.current = false;
            setHovered(null);
            setCurrent(null);
          }}
          aria-label={`Remove ${target.label}`}
          title={`Remove ${target.label}`}
          className="absolute z-10 flex size-7 -translate-x-full items-center justify-center rounded-full border border-foreground/12 bg-background text-foreground/55 shadow-sm transition-colors hover:border-red-500/30 hover:bg-red-500/[0.08] hover:text-red-600 dark:hover:text-red-400"
          style={{ left: targetBox.left, top: targetBox.top }}
        >
          <Trash2 className="size-3.5" />
        </button>
      )}

      {/* Formatting, over a selection */}
      {editor && bubble && (
        <div
          className="absolute z-20 flex -translate-x-1/2 -translate-y-full items-center gap-0.5 rounded-xl border border-foreground/15 bg-background/95 p-1 shadow-xl backdrop-blur"
          style={{ left: bubble.x, top: bubble.y }}
          onMouseDown={e => e.preventDefault()}
        >
          {(
            [
              ['Bold', Bold, () => editor.chain().focus().toggleBold().run(), editor.isActive('bold')],
              ['Italic', Italic, () => editor.chain().focus().toggleItalic().run(), editor.isActive('italic')],
              ['Strikethrough', Strikethrough, () => editor.chain().focus().toggleStrike().run(), editor.isActive('strike')],
              ['Highlight', Highlighter, () => editor.chain().focus().toggleHighlight().run(), editor.isActive('highlight')],
              ['Heading', Heading2, () => editor.chain().focus().toggleHeading({ level: 2 }).run(), editor.isActive('heading', { level: 2 })],
              ['Quote', Quote, () => editor.chain().focus().toggleBlockquote().run(), editor.isActive('blockquote')],
              ['Bulleted list', List, () => editor.chain().focus().toggleBulletList().run(), editor.isActive('bulletList')],
            ] as const
          ).map(([label, Icon, run, on]) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              title={label}
              aria-pressed={on}
              onClick={run}
              className={`flex size-8 items-center justify-center rounded-lg transition-colors ${on ? 'bg-foreground text-background' : 'text-foreground/70 hover:bg-foreground/[0.08] hover:text-foreground'}`}
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      )}

      {/* The "/" menu */}
      {editor && slash && items.length > 0 && (
        <div
          role="listbox"
          aria-label="Insert"
          className="absolute z-20 w-[260px] overflow-hidden rounded-2xl border border-foreground/15 bg-background/95 py-1.5 shadow-2xl backdrop-blur"
          style={{ left: Math.min(slash.x, (wrapRef.current?.clientWidth ?? 600) - 270), top: slash.y }}
          onMouseDown={e => e.preventDefault()}
        >
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={i === slash.index}
              onMouseEnter={() => setSlash(s => s && { ...s, index: i })}
              onClick={() => choose(item)}
              className={`flex w-full items-center gap-3 px-3 py-2 text-left ${i === slash.index ? 'bg-foreground/[0.07]' : ''}`}
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-foreground/12 text-foreground/70">
                <item.icon className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[14px] text-foreground">{item.label}</span>
                <span className="block text-[12px] text-foreground/50">{item.hint}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {/* "[[": link another entry */}
      {editor && linkAsk && (
        <div
          role="listbox"
          aria-label="Link an entry"
          className="absolute z-20 w-[300px] overflow-hidden rounded-2xl border border-foreground/15 bg-background/95 py-1.5 shadow-2xl backdrop-blur"
          style={{ left: Math.min(linkAsk.x, (wrapRef.current?.clientWidth ?? 600) - 310), top: linkAsk.y }}
          onMouseDown={e => e.preventDefault()}
        >
          <p className="px-3 pb-1 pt-0.5 font-sans text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Link to an entry</p>
          {linkMatches.length === 0 ? (
            <p className="px-3 py-2 font-sans text-[13px] text-foreground/50">No entries match.</p>
          ) : (
            linkMatches.map((x, i) => (
              <button
                key={x.key}
                type="button"
                role="option"
                aria-selected={i === linkAsk.index}
                onMouseEnter={() => setLinkAsk(s => s && { ...s, index: i })}
                onClick={() => chooseLink(x)}
                className={`block w-full truncate px-3 py-2 text-left font-sans text-[14px] text-foreground ${i === linkAsk.index ? 'bg-foreground/[0.07]' : ''}`}
              >
                {x.title}
              </button>
            ))
          )}
        </div>
      )}

      {/* Which verse? (then the real text is fetched and quoted) */}
      {editor && verseAsk && <VerseAsk at={verseAsk} editor={editor} onDone={() => setVerseAsk(null)} />}
    </div>
  );
}

function VerseAsk({ at, editor, onDone }: { at: { x: number; y: number }; editor: Editor; onDone: () => void }) {
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const insert = async () => {
    const r = parseRef(ref);
    if (!r) return setError('Try a reference like Romans 8:28 or Psalm 23:1-3');
    setBusy(true);
    setError(null);
    try {
      const p = await fetchPassage({ book: r.book, chapter: r.chapter }, { translation: 'BSB' });
      const from = r.verse ?? 1;
      const to = r.endVerse ?? r.verse ?? Math.min(p.verses.length, 6);
      const text = p.verses
        .filter(v => v.number >= from && v.number <= to)
        .map(v => v.text.trim())
        .join(' ');
      if (!text) throw new Error('empty');
      const label = `${r.book === 'Psalms' ? 'Psalm' : r.book} ${r.chapter}${r.verse ? `:${r.verse}${r.endVerse ? `–${r.endVerse}` : ''}` : ''}`;
      insertBlock(editor, [{ type: 'verse', attrs: { ref: label }, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] }, { type: 'paragraph' }]);
      onDone();
    } catch {
      setError('Couldn’t load that passage. Check the reference and try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="absolute z-20 w-[300px] rounded-2xl border border-foreground/15 bg-background/95 p-3 shadow-2xl backdrop-blur" style={{ left: at.x, top: at.y }}>
      <p className="mb-2 text-[12px] text-foreground/60">Which passage?</p>
      <div className="flex gap-2">
        <input
          autoFocus
          value={ref}
          onChange={e => setRef(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') insert();
            if (e.key === 'Escape') onDone();
          }}
          placeholder="e.g. Romans 8:28"
          className="h-9 min-w-0 flex-1 rounded-full border border-foreground/15 bg-transparent px-3 text-[13px] text-foreground outline-none placeholder:text-foreground/35 focus:border-foreground/35"
        />
        <button type="button" onClick={insert} disabled={busy} className="flex h-9 items-center rounded-full bg-foreground px-3 text-[13px] font-medium text-background disabled:opacity-60">
          {busy ? <Loader2 className="size-4 animate-spin" /> : 'Insert'}
        </button>
      </div>
      {error && <p className="mt-2 text-[12px] text-foreground/60">{error}</p>}
    </div>
  );
}
