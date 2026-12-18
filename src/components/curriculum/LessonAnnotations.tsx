// ============ Writing in the lesson ============
//
// Select any words in the lesson to highlight them (four highlighter colours), add a comment in the
// margin, or stick a note beside them, like writing in a textbook. Tap a highlight to change its
// colour, add a note, or remove it. Highlights are painted with the browser's highlight layer
// (CSS Custom Highlights), so the lesson's text itself is never changed.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MessageSquare, StickyNote, Trash2, X } from 'lucide-react';
import {
  ANNOTATIONS_EVENT,
  COLOURS,
  addAnnotation,
  annotationsFor,
  contextOf,
  locate,
  removeAnnotation,
  updateAnnotation,
  type Annotation,
  type HighlightColour,
} from '@/lib/curriculum/annotations';

const ORDER: HighlightColour[] = ['yellow', 'green', 'blue', 'pink'];
/** Wide enough for comments and notes in a margin beside the text */
const MARGIN_AT = 640;
const CARD_W = 200;
const supported = () => typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined';

type Spot = { x: number; y: number };

export function AnnotatedLesson({ lessonId, children }: { lessonId: string; children: React.ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const proseRef = useRef<HTMLDivElement>(null);
  const [anns, setAnns] = useState(() => annotationsFor(lessonId));
  const [pending, setPending] = useState<(Spot & { start: number; end: number }) | null>(null);
  const [menu, setMenu] = useState<(Spot & { id: string }) | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [cards, setCards] = useState<{ id: string; top: number }[]>([]);
  const [width, setWidth] = useState(0);
  // Where each annotation sits in the text (for taps), kept from the last paint
  const placed = useRef(new Map<string, { start: number; end: number }>());

  useEffect(() => {
    const on = () => setAnns(annotationsFor(lessonId));
    on();
    window.addEventListener(ANNOTATIONS_EVENT, on);
    return () => window.removeEventListener(ANNOTATIONS_EVENT, on);
  }, [lessonId]);

  /** The lesson's text, and a way to turn character offsets into places in the page */
  const index = useCallback(() => {
    const root = proseRef.current;
    if (!root) return null;
    const nodes: { node: Text; start: number }[] = [];
    let text = '';
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      nodes.push({ node: n as Text, start: text.length });
      text += (n as Text).data;
    }
    const at = (offset: number) => {
      let i = nodes.length - 1;
      while (i > 0 && nodes[i].start > offset) i--;
      const n = nodes[i];
      return n ? { node: n.node, offset: Math.min(offset - n.start, n.node.data.length) } : null;
    };
    const rangeOf = (start: number, end: number) => {
      const a = at(start);
      const b = at(end);
      if (!a || !b) return null;
      const r = document.createRange();
      r.setStart(a.node, a.offset);
      r.setEnd(b.node, b.offset);
      return r;
    };
    const offsetOf = (node: Node, offset: number) => {
      const r = document.createRange();
      r.setStart(root, 0);
      r.setEnd(node, offset);
      return r.toString().length;
    };
    return { text, rangeOf, offsetOf };
  }, []);

  const wide = width >= MARGIN_AT;
  const withCards = anns.filter(a => a.kind !== 'highlight');

  // Paint the highlights, and place comments and notes beside their words
  const paint = useCallback(() => {
    const idx = index();
    const wrap = wrapRef.current;
    if (!idx || !wrap) return;
    placed.current.clear();
    const byColour = new Map<HighlightColour, Range[]>();
    const tops: { id: string; top: number }[] = [];
    const base = wrap.getBoundingClientRect().top;
    for (const a of anns) {
      const at = locate(idx.text, a);
      if (!at) continue;
      placed.current.set(a.id, at);
      const r = idx.rangeOf(at.start, at.end);
      if (!r) continue;
      byColour.set(a.colour, [...(byColour.get(a.colour) ?? []), r]);
      if (a.kind !== 'highlight') tops.push({ id: a.id, top: r.getBoundingClientRect().top - base });
    }
    if (supported()) for (const c of ORDER) CSS.highlights.set(`wl-${c}`, new Highlight(...(byColour.get(c) ?? [])));
    // Cards in the margin never overlap: each starts below the one before
    tops.sort((a, b) => a.top - b.top);
    let floor = -Infinity;
    const laid = tops.map(t => {
      const h = wrap.querySelector<HTMLElement>(`[data-card="${t.id}"]`)?.offsetHeight ?? 96;
      const top = Math.max(t.top, floor);
      floor = top + h + 10;
      return { id: t.id, top };
    });
    setCards(prev => (JSON.stringify(prev) === JSON.stringify(laid) ? prev : laid));
  }, [anns, index]);

  useLayoutEffect(() => {
    paint();
  });
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(() => {
      setWidth(wrap.clientWidth);
      paint();
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [paint]);
  // Leaving the lesson: clear its highlights from the page
  useEffect(
    () => () => {
      if (supported()) ORDER.forEach(c => CSS.highlights.delete(`wl-${c}`));
    },
    [],
  );

  const spotOf = (rect: DOMRect): Spot => {
    const w = wrapRef.current!.getBoundingClientRect();
    return { x: rect.left + rect.width / 2 - w.left, y: rect.top - w.top };
  };

  /** A new selection inside the lesson: offer the highlighters */
  const onSelect = () =>
    window.setTimeout(() => {
      const sel = window.getSelection();
      const idx = index();
      if (!sel || sel.isCollapsed || !sel.rangeCount || !idx || !proseRef.current) return setPending(null);
      const r = sel.getRangeAt(0);
      if (!proseRef.current.contains(r.commonAncestorContainer)) return setPending(null);
      let start = idx.offsetOf(r.startContainer, r.startOffset);
      let end = idx.offsetOf(r.endContainer, r.endOffset);
      while (start < end && /\s/.test(idx.text[start])) start++;
      while (end > start && /\s/.test(idx.text[end - 1])) end--;
      if (end - start < 2) return setPending(null);
      setMenu(null);
      setPending({ ...spotOf(r.getBoundingClientRect()), start, end });
    }, 0);

  /** A tap on a highlight: its menu */
  const onTap = (e: React.MouseEvent) => {
    if (window.getSelection()?.isCollapsed === false) return;
    const idx = index();
    const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
    const caret = doc.caretPositionFromPoint?.(e.clientX, e.clientY);
    const range = caret ? null : document.caretRangeFromPoint?.(e.clientX, e.clientY);
    const node = caret?.offsetNode ?? range?.startContainer;
    const off = caret?.offset ?? range?.startOffset;
    if (!idx || !node || off === undefined || !proseRef.current?.contains(node)) return;
    const at = idx.offsetOf(node, off);
    const hit = anns.find(a => {
      const p = placed.current.get(a.id);
      return p && at >= p.start && at <= p.end;
    });
    if (!hit) return setMenu(null);
    const w = wrapRef.current!.getBoundingClientRect();
    setPending(null);
    setMenu({ id: hit.id, x: e.clientX - w.left, y: e.clientY - w.top - 8 });
  };

  const create = (kind: Annotation['kind'], colour: HighlightColour = 'yellow') => {
    const idx = index();
    if (!pending || !idx) return;
    const a = addAnnotation({ lessonId, kind, colour, ...contextOf(idx.text, pending.start, pending.end), ...(kind === 'highlight' ? {} : { text: '' }) });
    window.getSelection()?.removeAllRanges();
    setPending(null);
    if (kind !== 'highlight') setEditing(a.id);
  };

  // Escape closes whatever is open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setPending(null);
      setMenu(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const menuAnn = menu ? anns.find(a => a.id === menu.id) : undefined;

  return (
    <div ref={wrapRef} className="relative" style={{ paddingRight: withCards.length ? (wide ? CARD_W + 20 : 34) : undefined }}>
      <style>{ORDER.map(c => `::highlight(wl-${c}){background-color:${COLOURS[c].mark};color:inherit}.dark ::highlight(wl-${c}){background-color:${COLOURS[c].dark}}`).join('')}</style>

      <div ref={proseRef} onMouseUp={onSelect} onKeyUp={onSelect} onTouchEnd={onSelect} onClick={onTap}>
        {children}
      </div>

      {/* Comments and sticky notes: in the margin when there's room, otherwise a small mark at the edge */}
      {withCards.map(a => {
        const top = cards.find(c => c.id === a.id)?.top;
        if (top === undefined) return null;
        if (!wide && editing !== a.id)
          return (
            <button
              key={a.id}
              type="button"
              data-card={a.id}
              onClick={() => setEditing(a.id)}
              className={`absolute -right-1 flex size-7 items-center justify-center rounded-full shadow-md ${a.kind === 'note' ? 'bg-[#fbe7a1] text-[#6b5414]' : 'bg-background text-foreground/70 ring-1 ring-border'}`}
              style={{ top }}
              aria-label={a.kind === 'note' ? 'Open sticky note' : 'Open comment'}
            >
              {a.kind === 'note' ? <StickyNote className="size-3.5" /> : <MessageSquare className="size-3.5" />}
            </button>
          );
        return (
          <MarginCard
            key={a.id}
            a={a}
            top={top}
            floating={!wide}
            editing={editing === a.id}
            onEdit={() => setEditing(a.id)}
            onDone={() => setEditing(null)}
          />
        );
      })}

      {/* Highlighters for a new selection */}
      {pending && (
        <div
          className="absolute z-30 flex -translate-x-1/2 -translate-y-full items-center gap-1 rounded-full border border-border/40 bg-background/95 px-2 py-1.5 shadow-lg backdrop-blur"
          style={{ left: Math.max(130, Math.min(pending.x, width - 130)), top: pending.y - 8 }}
          onMouseDown={e => e.preventDefault()}
          role="toolbar"
          aria-label="Highlight or write a note"
        >
          {ORDER.map(c => (
            <button key={c} type="button" onClick={() => create('highlight', c)} className="size-6 rounded-full ring-1 ring-black/10 transition-transform hover:scale-110" style={{ background: COLOURS[c].mark }} aria-label={`Highlight ${COLOURS[c].name.toLowerCase()}`} />
          ))}
          <span className="mx-1 h-5 w-px bg-border" />
          <button type="button" onClick={() => create('comment')} className="flex items-center gap-1 rounded-full px-2 py-1 text-xs text-foreground/80 hover:bg-foreground/[0.06]">
            <MessageSquare className="size-3.5" /> Comment
          </button>
          <button type="button" onClick={() => create('note')} className="flex items-center gap-1 rounded-full px-2 py-1 text-xs text-foreground/80 hover:bg-foreground/[0.06]">
            <StickyNote className="size-3.5" /> Sticky note
          </button>
        </div>
      )}

      {/* An existing highlight: change it, add a note, or remove it */}
      {menu && menuAnn && (
        <div
          className="absolute z-30 flex -translate-x-1/2 -translate-y-full items-center gap-1 rounded-full border border-border/40 bg-background/95 px-2 py-1.5 shadow-lg backdrop-blur"
          style={{ left: Math.max(150, Math.min(menu.x, width - 150)), top: menu.y }}
          role="toolbar"
          aria-label="Your highlight"
        >
          {ORDER.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => updateAnnotation(menuAnn.id, { colour: c })}
              className={`size-6 rounded-full ring-1 transition-transform hover:scale-110 ${menuAnn.colour === c ? 'ring-2 ring-foreground/60' : 'ring-black/10'}`}
              style={{ background: COLOURS[c].mark }}
              aria-label={`Make it ${COLOURS[c].name.toLowerCase()}`}
            />
          ))}
          <span className="mx-1 h-5 w-px bg-border" />
          {menuAnn.kind === 'highlight' ? (
            <>
              <button type="button" onClick={() => (updateAnnotation(menuAnn.id, { kind: 'comment', text: '' }), setEditing(menuAnn.id), setMenu(null))} className="flex items-center gap-1 rounded-full px-2 py-1 text-xs text-foreground/80 hover:bg-foreground/[0.06]">
                <MessageSquare className="size-3.5" /> Comment
              </button>
              <button type="button" onClick={() => (updateAnnotation(menuAnn.id, { kind: 'note', text: '' }), setEditing(menuAnn.id), setMenu(null))} className="flex items-center gap-1 rounded-full px-2 py-1 text-xs text-foreground/80 hover:bg-foreground/[0.06]">
                <StickyNote className="size-3.5" /> Sticky note
              </button>
            </>
          ) : (
            <button type="button" onClick={() => (setEditing(menuAnn.id), setMenu(null))} className="flex items-center gap-1 rounded-full px-2 py-1 text-xs text-foreground/80 hover:bg-foreground/[0.06]">
              {menuAnn.kind === 'note' ? <StickyNote className="size-3.5" /> : <MessageSquare className="size-3.5" />} Edit
            </button>
          )}
          <button type="button" onClick={() => (removeAnnotation(menuAnn.id), setMenu(null))} className="rounded-full p-1.5 text-foreground/60 hover:bg-foreground/[0.06] hover:text-foreground" aria-label="Remove highlight">
            <Trash2 className="size-3.5" />
          </button>
          <button type="button" onClick={() => setMenu(null)} className="rounded-full p-1.5 text-foreground/50 hover:bg-foreground/[0.06]" aria-label="Close">
            <X className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

/** A comment (a margin note) or a sticky note, beside its words */
function MarginCard({ a, top, floating, editing, onEdit, onDone }: { a: Annotation; top: number; floating: boolean; editing: boolean; onEdit: () => void; onDone: () => void }) {
  const [draft, setDraft] = useState(a.text ?? '');
  useEffect(() => setDraft(a.text ?? ''), [a.text, editing]);
  const note = a.kind === 'note';
  const save = () => {
    const t = draft.trim();
    // Nothing written: it stays a plain highlight
    updateAnnotation(a.id, t ? { text: t } : { kind: 'highlight', text: undefined });
    onDone();
  };
  return (
    <div
      data-card={a.id}
      className={`absolute z-20 rounded-lg p-3 text-[13px] leading-snug shadow-md ${note ? 'rotate-[-1deg] bg-[#fbe7a1] text-[#3d3112] shadow-[0_6px_16px_rgba(0,0,0,0.18)]' : 'border border-border/40 bg-background text-foreground/85'}`}
      style={floating ? { top: top + 28, right: 0, left: 0, maxWidth: 360, marginLeft: 'auto' } : { top, right: 0, width: CARD_W }}
    >
      <p className={`mb-1.5 line-clamp-2 border-l-2 pl-2 text-[11px] italic ${note ? 'border-[#c9a83a] text-[#6b5414]' : 'text-foreground/50'}`} style={note ? undefined : { borderColor: COLOURS[a.colour].mark }}>
        {a.quote}
      </p>
      {editing ? (
        <>
          <textarea
            autoFocus
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save();
              if (e.key === 'Escape') onDone();
            }}
            rows={3}
            placeholder={note ? 'Write your note…' : 'Add a comment…'}
            className={`w-full resize-none rounded-md border px-2 py-1.5 outline-none ${note ? 'border-[#d8bf6a] bg-[#fff4c4] placeholder:text-[#8a7536]' : 'border-border/50 bg-transparent placeholder:text-foreground/35 focus:border-foreground/30'}`}
          />
          <div className="mt-1.5 flex justify-end gap-2">
            <button type="button" onClick={onDone} className={`text-xs ${note ? 'text-[#6b5414]' : 'text-foreground/55'} hover:underline`}>
              Cancel
            </button>
            <button type="button" onClick={save} className={`rounded-full px-3 py-1 text-xs font-medium ${note ? 'bg-[#3d3112] text-[#fbe7a1]' : 'bg-foreground text-background'}`}>
              Save
            </button>
          </div>
        </>
      ) : (
        <button type="button" onClick={onEdit} className="block w-full whitespace-pre-wrap text-left">
          {a.text || <span className="opacity-60">{note ? 'Empty note' : 'Empty comment'}</span>}
        </button>
      )}
    </div>
  );
}
