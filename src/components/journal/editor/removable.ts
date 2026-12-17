// ============ Everything you add to a page can be taken out again ============
//
// Tables, prayers, verse quotes, dividers, quotes, code blocks and checklists each get a remove
// button (on hover, or while the cursor is inside), and Backspace in an empty table, prayer or verse
// removes it, the way it would remove an empty line.

import { Extension, type Editor } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';

/** The kinds of element with a remove button, and what to call them */
export const REMOVABLE: Record<string, string> = {
  table: 'table',
  prayer: 'prayer',
  verse: 'verse',
  horizontalRule: 'divider',
  codeBlock: 'code block',
  blockquote: 'quote',
  taskList: 'checklist',
};

export interface Removable {
  pos: number;
  node: PMNode;
  label: string;
  dom: HTMLElement;
}

/** The removable element a DOM element belongs to (the innermost one), if any */
export function removableAt(editor: Editor, target: Element | null): Removable | null {
  const view = editor.view;
  if (!target || !view.dom.contains(target)) return null;
  let best: Removable | null = null;
  editor.state.doc.descendants((node, pos) => {
    if (!REMOVABLE[node.type.name]) return true;
    const dom = view.nodeDOM(pos) as HTMLElement | null;
    if (dom && dom.nodeType === 1 && (dom === target || dom.contains(target))) {
      best = { pos, node, label: REMOVABLE[node.type.name], dom };
      return true; // look inside for a nearer one (a quote inside a prayer)
    }
    return false;
  });
  return best;
}

/** The removable element around the cursor, if any (innermost) */
export function removableAtSelection(editor: Editor): Removable | null {
  const { $from } = editor.state.selection;
  for (let d = $from.depth; d > 0; d--) {
    const node = $from.node(d);
    if (REMOVABLE[node.type.name]) {
      const pos = $from.before(d);
      const dom = editor.view.nodeDOM(pos) as HTMLElement | null;
      if (dom && dom.nodeType === 1) return { pos, node, label: REMOVABLE[node.type.name], dom };
    }
  }
  // A divider is selected as a whole (it has no inside)
  const sel = editor.state.selection as { node?: PMNode; from: number };
  if (sel.node && REMOVABLE[sel.node.type.name]) {
    const dom = editor.view.nodeDOM(sel.from) as HTMLElement | null;
    if (dom && dom.nodeType === 1) return { pos: sel.from, node: sel.node, label: REMOVABLE[sel.node.type.name], dom };
  }
  return null;
}

export function removeBlock(editor: Editor, r: Pick<Removable, 'pos' | 'node'>) {
  // Make sure it's still there (the page may have changed since the button appeared)
  if (editor.state.doc.nodeAt(r.pos) !== r.node) return;
  editor.chain().focus().deleteRange({ from: r.pos, to: r.pos + r.node.nodeSize }).run();
}

/** Backspace at the start of an empty table, prayer or verse removes it */
export const RemoveEmptyBlocks = Extension.create({
  name: 'removeEmptyBlocks',
  addKeyboardShortcuts() {
    return {
      Backspace: ({ editor }) => {
        const { selection } = editor.state;
        if (!selection.empty) return false;
        const { $from } = selection;
        if ($from.parentOffset !== 0) return false;
        for (let d = $from.depth; d > 0; d--) {
          const node = $from.node(d);
          if (!['table', 'prayer', 'verse'].includes(node.type.name)) continue;
          if (node.textContent.trim()) return false;
          // Only from the very start of it (the first cell, the first line)
          // (each level down from it to the line adds one step, so the very first line starts here)
          if ($from.start($from.depth) !== $from.start(d) + ($from.depth - d)) return false;
          const pos = $from.before(d);
          editor.chain().deleteRange({ from: pos, to: pos + node.nodeSize }).run();
          return true;
        }
        return false;
      },
    };
  },
});

/**
 * Add a block (a prayer, a verse, a table) where the cursor is, but never inside a prayer or verse
 * (that would nest one box in another): then it goes just after it.
 */
export function insertBlock(editor: Editor, content: object | object[]) {
  const { $from } = editor.state.selection;
  for (let d = $from.depth; d > 0; d--) {
    if (['prayer', 'verse', 'table'].includes($from.node(d).type.name)) {
      return editor.chain().focus().insertContentAt($from.after(d), content).run();
    }
  }
  return editor.chain().focus().insertContent(content).run();
}
