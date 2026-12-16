// ============ Journal blocks: prayers, verse quotes, and Scripture/#tag styling ============
//
// Saved as readable text (markdown), so the journal stays plain and portable:
//   :::prayer {answered="2026-12-16"}      a prayer, answered or still being prayed
//   Lord, give her strength this week.
//   :::
//
//   :::verse {ref="Romans 8:28"}           a verse quote (Berean Standard Bible)
//   And we know that God works all things together for the good…
//   :::

import { Extension, Node, createBlockMarkdownSpec, mergeAttributes } from '@tiptap/core';
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from '@tiptap/react';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { Node as PMNode } from '@tiptap/pm/model';
import { BookOpen, Check, HandHeart, RotateCcw } from 'lucide-react';
import { REF_RE, TAG_RE } from './refs';

const ACCENT = 'text-[#3977C4] dark:text-[#79A4D8]';
const shortDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// ---- Prayer ----

function PrayerView({ node, updateAttributes, editor }: ReactNodeViewProps) {
  const answered = node.attrs.answered as string | null;
  return (
    <NodeViewWrapper
      className={`my-4 rounded-2xl border px-4 py-3 ${answered ? 'border-[#3977C4]/35 bg-[#3977C4]/[0.07]' : 'border-foreground/15 bg-foreground/[0.03]'}`}
      data-prayer
    >
      <div contentEditable={false} className="mb-1 flex select-none items-center justify-between gap-2 font-sans">
        <span className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] ${answered ? ACCENT : 'text-foreground/55'}`}>
          {answered ? <Check className="size-3.5" /> : <HandHeart className="size-3.5" />}
          {answered ? `Answered · ${shortDate(answered)}` : 'Prayer'}
        </span>
        {editor.isEditable && (
          <button
            type="button"
            onClick={() => updateAttributes({ answered: answered ? null : todayIso() })}
            className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] text-foreground/55 hover:bg-foreground/[0.06] hover:text-foreground"
          >
            {answered ? <RotateCcw className="size-3" /> : <Check className="size-3" />}
            {answered ? 'Still praying' : 'Mark answered'}
          </button>
        )}
      </div>
      <NodeViewContent className="font-scripture text-[17px] leading-8 text-foreground/90" />
    </NodeViewWrapper>
  );
}

export const Prayer = Node.create({
  name: 'prayer',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes() {
    return {
      answered: {
        default: null,
        parseHTML: el => el.getAttribute('data-answered'),
        renderHTML: attrs => (attrs.answered ? { 'data-answered': attrs.answered } : {}),
      },
    };
  },
  parseHTML: () => [{ tag: 'div[data-prayer]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-prayer': '' }), 0],
  addNodeView() {
    return ReactNodeViewRenderer(PrayerView);
  },
  ...createBlockMarkdownSpec({ nodeName: 'prayer', allowedAttributes: ['answered'] }),
});

// ---- Verse quote ----

function VerseView({ node }: ReactNodeViewProps) {
  const ref = node.attrs.ref as string;
  return (
    <NodeViewWrapper className="my-4 border-l-2 border-[#3977C4]/50 pl-4" data-verse>
      <NodeViewContent className="font-scripture text-[17px] italic leading-8 text-foreground/85" />
      <span contentEditable={false} className="mt-1 flex select-none items-center gap-1.5 font-sans text-[13px] not-italic">
        <button type="button" data-open-ref={ref} className={`flex items-center gap-1 ${ACCENT} hover:underline`}>
          <BookOpen className="size-3.5" /> {ref}
        </button>
        <span className="text-foreground/40">BSB</span>
      </span>
    </NodeViewWrapper>
  );
}

export const VerseQuote = Node.create({
  name: 'verse',
  group: 'block',
  content: 'paragraph+',
  defining: true,
  addAttributes() {
    return {
      ref: {
        default: '',
        parseHTML: el => el.getAttribute('data-ref') ?? '',
        renderHTML: attrs => ({ 'data-ref': attrs.ref }),
      },
    };
  },
  parseHTML: () => [{ tag: 'div[data-verse]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-verse': '' }), 0],
  addNodeView() {
    return ReactNodeViewRenderer(VerseView);
  },
  ...createBlockMarkdownSpec({ nodeName: 'verse', allowedAttributes: ['ref'] }),
});

// ---- Scripture references and #tags, styled as they're typed ----

function decorate(doc: PMNode) {
  const decos: Decoration[] = [];
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    for (const m of node.text.matchAll(new RegExp(REF_RE.source, 'g'))) {
      const from = pos + (m.index ?? 0);
      const to = from + m[0].length;
      decos.push(Decoration.inline(from, to, { class: 'wl-ref' }));
      // A small button after it opens the passage (clicking the words themselves just places the cursor)
      decos.push(
        Decoration.widget(
          to,
          () => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'wl-ref-open';
            b.setAttribute('data-open-ref', m[0]);
            b.setAttribute('aria-label', `Open ${m[0]}`);
            b.contentEditable = 'false';
            b.textContent = '↗';
            return b;
          },
          { side: 1, key: `ref-${from}-${m[0]}` }
        )
      );
    }
    for (const m of node.text.matchAll(new RegExp(TAG_RE.source, 'g'))) {
      const from = pos + (m.index ?? 0) + m[1].length;
      decos.push(Decoration.inline(from, from + m[2].length + 1, { class: 'wl-tag' }));
    }
  });
  return DecorationSet.create(doc, decos);
}

export const ScriptureAndTags = Extension.create({
  name: 'scriptureAndTags',
  addProseMirrorPlugins() {
    const key = new PluginKey('scriptureAndTags');
    return [
      new Plugin({
        key,
        state: {
          init: (_, { doc }) => decorate(doc),
          apply: (tr, old) => (tr.docChanged ? decorate(tr.doc) : old),
        },
        props: {
          decorations(state) {
            return key.getState(state);
          },
        },
      }),
    ];
  },
});
