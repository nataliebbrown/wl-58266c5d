// ============ The journal's page column: one editor per kind of entry ============

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { Selection } from '@tiptap/pm/state';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Check, Lightbulb, Trash2, X } from 'lucide-react';
import { deleteGeneralJournalEntry, getGeneralJournalEntry, saveGeneralJournalEntry, SAVE_FAILED_MESSAGE } from '@/lib/journalStorage';
import { getInsight } from '@/lib/insights';
import { GOD_ATTRIBUTES, addPortraitEntry, getAttribute, getPortraitEntries, updatePortraitEntry } from '@/lib/portraits';
import { KIND_LABEL, type JournalItem } from '@/lib/journal/items';
import { trashItem } from '@/lib/journal/organize';
import { JournalEntryEditor } from './JournalEntryEditor';
import { RichEditor, fromPlainText } from './editor/RichEditor';
import { TeachingJournalPage } from './TeachingJournalPage';
import { CrisisCard } from '@/components/safety/CrisisCard';
import { JournalPrompt } from './JournalPrompt';

const ACCENT = 'text-[#3977C4] dark:text-[#79A4D8]';
const longDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : '');
const timeOf = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '');

/** Asks once before deleting */
function DeleteButton({ onDelete, label = 'Delete' }: { onDelete: () => void; label?: string }) {
  const [asking, setAsking] = useState(false);
  return asking ? (
    <span className="flex items-center gap-2 text-[12px]">
      <span className="text-foreground/60">Move to Recently deleted?</span>
      <button type="button" onClick={onDelete} className="rounded-full bg-foreground px-2.5 py-1 font-medium text-background">
        Delete
      </button>
      <button type="button" onClick={() => setAsking(false)} className="rounded-full px-2 py-1 text-foreground/60 hover:text-foreground">
        Cancel
      </button>
    </span>
  ) : (
    <button type="button" onClick={() => setAsking(true)} className="flex items-center gap-1 text-[12px] text-foreground/45 hover:text-foreground/80" aria-label={label}>
      <Trash2 className="size-3.5" /> {label}
    </button>
  );
}

/** Adds today's prompt to the end of the page (once), with the cursor ready beneath it */
function writePrompt(ed: Editor, prompt: string) {
  if (ed.getText().includes(prompt)) {
    ed.commands.focus('end');
    return;
  }
  const nodes = [{ type: 'paragraph', content: [{ type: 'text', text: prompt }] }, { type: 'paragraph' }];
  const end = ed.state.doc.content.size;
  if (ed.isEmpty) ed.chain().focus().insertContentAt({ from: 0, to: end }, nodes).focus('end').run();
  else ed.chain().insertContentAt(end, nodes).focus('end').run();
}

/**
 * A note or daily page: title and body, saved as you type. `showPrompt`: today's prompt above an
 * empty page; `startPrompt`: a prompt to begin the page with.
 */
export function NoteEditor({
  id,
  defaultTitle,
  onChanged,
  onDeleted,
  autoFocus,
  showPrompt,
  startPrompt,
}: {
  id: string;
  defaultTitle?: string;
  onChanged: () => void;
  onDeleted: () => void;
  autoFocus?: boolean;
  showPrompt?: boolean;
  startPrompt?: string;
}) {
  const existing = getGeneralJournalEntry(id);
  const [title, setTitle] = useState(existing?.title ?? defaultTitle ?? '');
  // Written in this editor before: markdown; older entries are plain text (their line breaks kept)
  const [initial] = useState(() => (existing?.format === 'md' ? existing.text : fromPlainText(existing?.text ?? '')));
  const [text, setText] = useState(initial);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const created = useRef(existing?.createdAt ?? new Date().toISOString());
  const first = useRef(true);
  // Today's prompt: on a page not yet started (it stays while they write, so nothing jumps)
  const [promptShown] = useState(() => !!showPrompt && !existing?.text.trim());
  const editorRef = useRef<Editor | null>(null);
  const started = useRef(false);
  const onEditor = useCallback(
    (ed: Editor | null) => {
      editorRef.current = ed;
      if (ed && startPrompt && !started.current) {
        started.current = true;
        writePrompt(ed, startPrompt);
      }
    },
    [startPrompt],
  );
  // The title is one line that wraps (no sideways scrolling on a phone), growing to fit
  const titleRef = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const fit = () => {
      const el = titleRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [title]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setStatus('saving');
    const t = window.setTimeout(() => {
      const prev = getGeneralJournalEntry(id);
      let ok = true;
      if (!text.trim() && !title.trim()) {
        if (prev) ok = deleteGeneralJournalEntry(id);
      } else {
        ok = saveGeneralJournalEntry({ id, title: title.trim(), text, format: 'md', createdAt: prev?.createdAt ?? created.current, updatedAt: new Date().toISOString() });
      }
      setStatus(ok ? 'saved' : 'failed');
      onChanged();
    }, 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, text, id]);

  const saved = getGeneralJournalEntry(id);
  return (
    <div className="flex min-h-full flex-col">
    <div className="mx-auto flex w-full max-w-[720px] flex-col px-8 pb-8 pt-6 max-sm:px-5">
      <p className="text-center text-[12px] text-foreground/45">
        {longDate(saved?.updatedAt ?? created.current)} at {timeOf(saved?.updatedAt ?? created.current)}
      </p>
      {promptShown && <JournalPrompt className="mt-5" onWrite={p => editorRef.current && writePrompt(editorRef.current, p)} />}
      <textarea
        ref={titleRef}
        value={title}
        rows={1}
        // One line: a line break (typed or pasted) becomes a space
        onChange={e => setTitle(e.target.value.replace(/\s*[\r\n]+\s*/g, ' '))}
        onKeyDown={e => {
          // Enter moves on to the page itself
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            const ed = editorRef.current;
            if (!ed) return;
            // Right away (the editor's own focus waits a frame, and the next keys would land in the title)
            ed.view.dispatch(ed.state.tr.setSelection(Selection.atStart(ed.state.doc)));
            ed.view.focus();
          }
        }}
        placeholder="Title"
        aria-label="Title"
        enterKeyHint="next"
        autoFocus={autoFocus && !title && !startPrompt}
        className="mt-5 w-full resize-none overflow-hidden whitespace-pre-wrap break-words bg-transparent font-playfair text-[30px] leading-tight text-foreground outline-none placeholder:text-foreground/25"
      />
      <div className="mt-4">
        <RichEditor value={initial} title={title} onChange={md => setText(md.replace(/&nbsp;/g, ' ').trimEnd() === '' ? '' : md)} autoFocus={autoFocus && !!title && !startPrompt} onEditor={onEditor} />
        <CrisisCard text={text} />
      </div>
    </div>
      {/* Saved status and Delete: quiet, in the page's bottom-left corner, once there's something written */}
      {(saved || status !== 'idle') && (
      <CornerBar>
        {status === 'failed' ? (
          <span role="alert" className="text-[12px] text-destructive">{SAVE_FAILED_MESSAGE}</span>
        ) : (
          <span className="text-[12px] text-foreground/40">{status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved' : saved ? 'Saved' : ''}</span>
        )}
        {saved && (
          <DeleteButton
            onDelete={() => {
              trashItem(`note:${id}`, title.trim() || 'Untitled');
              onDeleted();
            }}
          />
        )}
      </CornerBar>
      )}
    </div>
  );
}

function InsightPage({ id, onDeleted }: { id: string; onDeleted: () => void }) {
  const navigate = useNavigate();
  const insight = getInsight(id);
  if (!insight) return <Missing />;
  const ref = insight.source?.reference;
  return (
    <div className="flex min-h-full flex-col">
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-4 px-8 pb-8 pt-6 max-sm:px-5">
      <p className="text-center text-[12px] text-foreground/45">{longDate(insight.createdAt)}</p>
      <p className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] ${ACCENT}`}>
        <Lightbulb className="size-3.5" /> Saved insight
      </p>
      <h1 className="font-playfair text-[30px] leading-tight text-foreground">{insight.title}</h1>
      <p className="whitespace-pre-line font-scripture text-[18px] leading-8 text-foreground/90">{insight.content}</p>
      {insight.tags.length > 0 && <p className="text-[13px] text-foreground/50">{insight.tags.map(t => `#${t}`).join(' ')}</p>}
      {ref && /\d/.test(ref) && (
          <button
            type="button"
            className="flex items-center gap-1.5 self-start text-[13px] font-medium text-foreground/75 hover:text-foreground"
            onClick={() => {
              const m = ref.match(/^(.+?)\s+(\d+)(?::(\d+))?/);
              if (m) navigate('/bible', { state: { initialReference: { book: m[1] === 'Psalm' ? 'Psalms' : m[1], chapter: Number(m[2]), verse: m[3] ? Number(m[3]) : undefined } } });
            }}
          >
            <BookOpen className="size-4" /> {ref}
          </button>
      )}
    </div>
      <CornerBar>
        <DeleteButton
          onDelete={() => {
            trashItem(`insight:${id}`, insight.title || 'Insight');
            onDeleted();
          }}
        />
      </CornerBar>
    </div>
  );
}

/** Pick up to three of the attributes a portrait shows God by */
function AttributePicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {GOD_ATTRIBUTES.map(a => {
        const on = value.includes(a.id);
        return (
          <button
            key={a.id}
            type="button"
            aria-pressed={on}
            disabled={!on && value.length >= 3}
            onClick={() => onChange(on ? value.filter(x => x !== a.id) : [...value, a.id])}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] transition-colors disabled:opacity-35 ${
              on ? 'border-transparent bg-foreground text-background' : 'border-foreground/15 text-foreground/75 hover:bg-foreground/[0.06]'
            }`}
          >
            {on && <Check className="size-3" />}
            {a.name}
          </button>
        );
      })}
    </div>
  );
}

function PortraitPage({ id, onChanged, onDeleted }: { id: string; onChanged: () => void; onDeleted: () => void }) {
  const entry = getPortraitEntries().find(p => p.id === id);
  const [text, setText] = useState(entry?.text ?? '');
  const [reference, setReference] = useState(entry?.reference ?? '');
  const [attrs, setAttrs] = useState<string[]>(entry?.attributeIds ?? []);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      if (text.trim() && attrs.length) {
        updatePortraitEntry(id, { text: text.trim(), reference: reference.trim() || undefined, attributeIds: attrs });
        onChanged();
      }
    }, 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, reference, attrs]);
  if (!entry) return <Missing />;
  return (
    <div className="flex min-h-full flex-col">
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-4 px-8 pb-8 pt-6 max-sm:px-5">
      <p className="text-center text-[12px] text-foreground/45">{longDate(entry.createdAt)}</p>
      <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${ACCENT}`}>Portrait of God</p>
      <h1 className="font-playfair text-[28px] leading-tight text-foreground">God is {attrs.map(a => getAttribute(a)?.name.toLowerCase()).filter(Boolean).join(', ') || '…'}</h1>
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        rows={5}
        className="w-full resize-y bg-transparent font-scripture text-[18px] leading-8 text-foreground/90 outline-none"
        aria-label="What you saw of God"
      />
      <CrisisCard text={text} />
      <input value={reference} onChange={e => setReference(e.target.value)} placeholder="Passage (optional), e.g. Genesis 16" className="w-full rounded-xl border border-foreground/15 bg-transparent px-3 py-2 text-[14px] text-foreground outline-none placeholder:text-foreground/35 focus:border-foreground/35" />
      <div>
        <p className="mb-2 text-[12px] text-foreground/55">Shows God as (up to three)</p>
        <AttributePicker value={attrs} onChange={setAttrs} />
      </div>
    </div>
      <CornerBar>
        <DeleteButton
          onDelete={() => {
            trashItem(`portrait:${id}`, 'Portrait of God');
            onDeleted();
          }}
        />
      </CornerBar>
    </div>
  );
}

/** Write a new portrait: what you saw of God, where, and the attributes it shows Him by */
export function NewPortrait({ onSaved, onCancel }: { onSaved: (id: string) => void; onCancel: () => void }) {
  const [text, setText] = useState('');
  const [reference, setReference] = useState('');
  const [attrs, setAttrs] = useState<string[]>([]);
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-4 px-8 pb-16 pt-6 max-sm:px-5">
      <div className="flex items-center justify-between">
        <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${ACCENT}`}>New portrait of God</p>
        <button type="button" onClick={onCancel} aria-label="Cancel" className="rounded-full p-1 text-foreground/50 hover:text-foreground">
          <X className="size-4" />
        </button>
      </div>
      <h1 className="font-playfair text-[28px] leading-tight text-foreground">What did you see of God?</h1>
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        rows={5}
        autoFocus
        placeholder="e.g. “He didn’t leave Hagar alone in the desert. He saw her.”"
        className="w-full resize-y rounded-xl border border-foreground/15 bg-transparent px-4 py-3 font-scripture text-[18px] leading-8 text-foreground outline-none placeholder:text-foreground/30 focus:border-foreground/35"
      />
      <input value={reference} onChange={e => setReference(e.target.value)} placeholder="Passage (optional), e.g. Genesis 16" className="w-full rounded-xl border border-foreground/15 bg-transparent px-3 py-2 text-[14px] text-foreground outline-none placeholder:text-foreground/35 focus:border-foreground/35" />
      <div>
        <p className="mb-2 text-[12px] text-foreground/55">Which does it show God as? (up to three)</p>
        <AttributePicker value={attrs} onChange={setAttrs} />
      </div>
      <button
        type="button"
        disabled={!text.trim() || !attrs.length}
        onClick={() => {
          const p = addPortraitEntry({ attributeIds: attrs, text, reference: reference.trim() || undefined, source: 'journal' });
          if (p) onSaved(p.id);
        }}
        className="mt-2 self-start rounded-full bg-foreground px-5 py-2 text-[13px] font-medium text-background disabled:opacity-40"
      >
        Save portrait
      </button>
    </div>
  );
}

/** Pinned to the bottom-left corner of the page card (stays put while you scroll) */
function CornerBar({ children }: { children: React.ReactNode }) {
  return <div className="sticky bottom-0 mt-auto flex items-center gap-4 px-6 pb-4 pt-3">{children}</div>;
}

function Missing() {
  return <p className="p-8 text-sm text-foreground/50">This entry couldn’t be found.</p>;
}

/** The right column: the selected entry, in the editor for its kind */
export function JournalPage({
  item,
  lessonData,
  onChanged,
  onDeleted,
}: {
  item: JournalItem;
  lessonData: (lessonId: string) => { lessonTitle?: string; reflectionQuestions?: string[] };
  onChanged: () => void;
  onDeleted: () => void;
}) {
  switch (item.kind) {
    case 'note':
    case 'daily':
    case 'study':
      return <NoteEditor key={item.id} id={item.id} onChanged={onChanged} onDeleted={onDeleted} />;
    case 'lesson':
    case 'reflection':
      return (
        <div className="mx-auto w-full max-w-[720px] px-8 pb-16 pt-6 max-sm:px-5">
          <p className={`mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] ${ACCENT}`}>{KIND_LABEL[item.kind]}</p>
          <h1 className="mb-5 font-playfair text-[28px] leading-tight text-foreground">{lessonData(item.id).lessonTitle ?? item.title}</h1>
          <JournalEntryEditor key={item.key} type={item.kind} id={item.id} lessonId={item.id} {...lessonData(item.id)} />
        </div>
      );
    case 'teaching':
      return (
        <div className="mx-auto w-full max-w-[720px] px-8 pb-16 pt-6 max-sm:px-5">
          <TeachingJournalPage key={item.id} sessionId={item.id} onDelete={onDeleted} />
        </div>
      );
    case 'insight':
      return <InsightPage key={item.id} id={item.id} onDeleted={onDeleted} />;
    case 'portrait':
      return <PortraitPage key={item.id} id={item.id} onChanged={onChanged} onDeleted={onDeleted} />;
  }
}
