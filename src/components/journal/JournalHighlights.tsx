// ============ Journal: Highlights ============
//
// Every verse highlighted in the Bible reader, by chapter (the one highlighted most recently first):
// the color, the reference, the verse (in the BSB), and a note to add or change. Open the passage in
// the Bible, or take the highlight away.

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Highlighter, Search, Trash2, X } from 'lucide-react';
import { HIGHLIGHT_COLORS, getAllHighlights, removeHighlight, updateHighlightNote, type VerseHighlight } from '@/lib/highlights';
import { groupHighlights, highlightRef, searchHighlights } from '@/lib/journal/highlights';
import { fetchPassage } from '@/lib/bibleApi';
import { CrisisCard } from '@/components/safety/CrisisCard';

const HIGHLIGHTS_EVENT = 'journal:highlights';
const changed = () => window.dispatchEvent(new Event(HIGHLIGHTS_EVENT));

/** Highlights, kept fresh when one changes here */
export function useHighlights(): VerseHighlight[] {
  const [all, setAll] = useState(() => getAllHighlights());
  useEffect(() => {
    const on = () => setAll(getAllHighlights());
    window.addEventListener(HIGHLIGHTS_EVENT, on);
    window.addEventListener('focus', on);
    return () => {
      window.removeEventListener(HIGHLIGHTS_EVENT, on);
      window.removeEventListener('focus', on);
    };
  }, []);
  return all;
}

// ---- The verses' words, in the BSB (fetched a chapter at a time, kept for this visit) ----

const chapterText = new Map<string, Map<number, string> | 'failed'>();
const pending = new Map<string, Promise<void>>();
const chapterKey = (book: string, chapter: number) => `${book}:${chapter}`;

function loadChapter(book: string, chapter: number): Promise<void> {
  const k = chapterKey(book, chapter);
  if (chapterText.has(k)) return Promise.resolve();
  let p = pending.get(k);
  if (!p) {
    p = fetchPassage({ book, chapter }, { translation: 'BSB' })
      .then(passage => void chapterText.set(k, new Map(passage.verses.map(v => [v.number, v.text.trim()]))))
      .catch(() => void chapterText.set(k, 'failed'))
      .finally(() => pending.delete(k));
    pending.set(k, p);
  }
  return p;
}

const verseText = (h: Pick<VerseHighlight, 'book' | 'chapter' | 'verse'>): string | undefined => {
  const c = chapterText.get(chapterKey(h.book, h.chapter));
  return c && c !== 'failed' ? c.get(h.verse) : undefined;
};

/** Loads the given chapters' words (a few at a time) and re-renders as they arrive */
function useVerseTexts(chapters: { book: string; chapter: number }[]) {
  const [, setN] = useState(0);
  const want = chapters.map(c => chapterKey(c.book, c.chapter)).join('|');
  useEffect(() => {
    let live = true;
    (async () => {
      for (const c of chapters) {
        if (!live) return;
        if (chapterText.has(chapterKey(c.book, c.chapter))) continue;
        await loadChapter(c.book, c.chapter);
        if (live) setN(n => n + 1);
      }
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [want]);
}

/** The most chapters whose words the list fetches (the rest show their reference until opened) */
const LIST_CHAPTERS = 12;

export function HighlightsList({ selected, onSelect }: { selected: string | null; onSelect: (id: string) => void }) {
  const all = useHighlights();
  const [query, setQuery] = useState('');
  const groups = groupHighlights(searchHighlights(all, query, verseText));
  useVerseTexts(groupHighlights(all).slice(0, LIST_CHAPTERS));

  if (!all.length)
    return (
      <p className="px-3 py-6 text-center text-[13px] leading-relaxed text-foreground/50">
        When a verse speaks to you in the Bible, tap it and choose a color. Your highlights gather here, with room for a note.
      </p>
    );
  return (
    <div data-testid="journal-highlights">
      <div className="relative mx-2 mb-3">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground/35" />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search your highlights"
          aria-label="Search highlights"
          className="h-9 w-full rounded-full border border-foreground/12 bg-foreground/[0.04] pl-9 pr-8 text-[13px] text-foreground outline-none placeholder:text-foreground/40 focus:border-foreground/30"
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground" aria-label="Clear search">
            <X className="size-3.5" />
          </button>
        )}
      </div>
      {groups.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-foreground/50">Nothing matches your search.</p>}
      {groups.map(g => (
        <div key={g.label} className="mb-2">
          <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">{g.label}</p>
          <ul>
            {g.highlights.map(h => {
              const on = selected === h.id;
              const words = verseText(h);
              return (
                <li key={h.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(h.id)}
                    aria-current={on ? 'true' : undefined}
                    className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${on ? 'bg-foreground/[0.08]' : 'hover:bg-foreground/[0.04]'}`}
                  >
                    <span aria-hidden className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: HIGHLIGHT_COLORS[h.color]?.text ?? HIGHLIGHT_COLORS.gold.text }} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-medium text-foreground">{highlightRef(h)}</span>
                      {words && <span className="line-clamp-2 font-scripture text-[13px] leading-snug text-foreground/65">{words}</span>}
                      {h.note?.trim() && <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-snug text-foreground/55">Note: {h.note}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function HighlightDetail({ id, onRemoved }: { id: string | null; onRemoved: () => void }) {
  const navigate = useNavigate();
  const all = useHighlights();
  const h = all.find(x => x.id === id);
  useVerseTexts(h ? [{ book: h.book, chapter: h.chapter }] : []);
  if (!h)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
        <Highlighter className="size-8 text-foreground/25" />
        <p className="text-[14px] text-foreground/55">Choose a highlight to read it again and add a note.</p>
      </div>
    );
  return <HighlightPage key={h.id} h={h} onOpen={() => navigate('/bible', { state: { initialReference: { book: h.book, chapter: h.chapter } } })} onRemoved={onRemoved} />;
}

function HighlightPage({ h, onOpen, onRemoved }: { h: VerseHighlight; onOpen: () => void; onRemoved: () => void }) {
  const [note, setNote] = useState(h.note ?? '');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [asking, setAsking] = useState(false);
  const first = useRef(true);
  /** A note typed but not saved yet (saved if they move on within the half second) */
  const unsaved = useRef<string | null>(null);
  const loaded = chapterText.get(chapterKey(h.book, h.chapter));
  const words = verseText(h);

  // The note saves as you type
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setStatus('saving');
    unsaved.current = note;
    const t = window.setTimeout(() => {
      updateHighlightNote(h.book, h.chapter, h.verse, note.trim());
      unsaved.current = null;
      setStatus('saved');
      changed();
    }, 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note]);
  useEffect(
    () => () => {
      if (unsaved.current === null) return;
      updateHighlightNote(h.book, h.chapter, h.verse, unsaved.current.trim());
      changed();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const color = HIGHLIGHT_COLORS[h.color] ?? HIGHLIGHT_COLORS.gold;
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5 px-8 pb-16 pt-6 max-sm:px-5">
      <p className="text-center text-[12px] text-foreground/45">Highlighted {new Date(h.createdAt).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3977C4] dark:text-[#79A4D8]">
        <Highlighter className="size-3.5" /> Highlight
      </p>
      <h1 className="font-playfair text-[30px] leading-tight text-foreground">{highlightRef(h)}</h1>
      <blockquote className="rounded-xl px-4 py-3 font-scripture text-[18px] leading-8 text-foreground/90" style={{ background: color.bg }}>
        {words ?? <span className="text-[14px] text-foreground/55">{!loaded ? 'Loading the verse…' : 'The verse couldn’t be shown just now. Open it in the Bible to read it.'}</span>}
        {words && <span className="mt-1 block text-right font-sans text-[11px] text-foreground/45">BSB</span>}
      </blockquote>
      <p className="flex items-center gap-2 text-[12px] text-foreground/55">
        <span aria-hidden className="size-2.5 rounded-full" style={{ background: color.text }} /> {color.label}
      </p>
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="highlight-note" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">
            Your note
          </label>
          <span className="text-[11px] text-foreground/35">{status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved' : ''}</span>
        </div>
        <textarea
          id="highlight-note"
          value={note}
          onChange={e => setNote(e.target.value)}
          rows={4}
          placeholder="What is God showing you in this verse?"
          className="w-full resize-y rounded-xl border border-foreground/15 bg-transparent px-4 py-3 text-[15px] leading-relaxed text-foreground outline-none placeholder:text-foreground/35 focus:border-foreground/35"
        />
        <CrisisCard text={note} />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={onOpen} className="flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background hover:opacity-90">
          <BookOpen className="size-4" /> Open {h.book === 'Psalms' ? 'Psalm' : h.book} {h.chapter} in the Bible
        </button>
        {asking ? (
          <span className="flex items-center gap-2 text-[12px]">
            <span className="text-foreground/60">Remove this highlight{h.note?.trim() ? ' and its note' : ''}?</span>
            <button
              type="button"
              onClick={() => {
                removeHighlight(h.book, h.chapter, h.verse);
                changed();
                onRemoved();
              }}
              className="rounded-full bg-foreground px-2.5 py-1 font-medium text-background"
            >
              Remove
            </button>
            <button type="button" onClick={() => setAsking(false)} className="rounded-full px-2 py-1 text-foreground/60 hover:text-foreground">
              Cancel
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setAsking(true)} className="flex items-center gap-1 text-[12px] text-foreground/50 hover:text-foreground/80">
            <Trash2 className="size-3.5" /> Remove highlight
          </button>
        )}
      </div>
    </div>
  );
}
