// ============ Memory verses (in Practices) ============

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Plus, X } from 'lucide-react';
import { MEMORY_VERSES } from '@/lib/wholeness/content/memoryVerses';
import { ALL_AREAS, AREAS, type AreaId } from '@/lib/wholeness/areas';
import { LEARNED_STAGE, MEMORY_EVENT, addMemoryVerse, dueVerses, getLearning, removeMemoryVerse } from '@/lib/wholeness/memory';
import { MemoryPlayer } from '@/components/wholeness/MemoryPlayer';
import { PRACTICES } from '@/lib/today/practices';
import { placeOf, setPlace } from '@/lib/wholeness/plan';

export default function MemoryVerses() {
  const navigate = useNavigate();
  const [v, setV] = useState(0);
  useEffect(() => {
    const on = () => setV(x => x + 1);
    window.addEventListener(MEMORY_EVENT, on);
    return () => window.removeEventListener(MEMORY_EVENT, on);
  }, []);
  const learning = useMemo(() => getLearning(), [v]); // eslint-disable-line react-hooks/exhaustive-deps
  const due = useMemo(() => dueVerses(), [v]); // eslint-disable-line react-hooks/exhaustive-deps
  const [area, setArea] = useState<AreaId | 'all'>('all');
  const [playing, setPlaying] = useState(false);
  const practice = PRACTICES.find(p => p.id === 'memory')!;
  const [added, setAdded] = useState(() => !!placeOf(practice));
  const ids = new Set(learning.map(l => l.id));
  const choices = MEMORY_VERSES.filter(m => area === 'all' || m.area === area);

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8 sm:py-12" data-testid="memory-page">
          <button type="button" onClick={() => navigate('/practices')} className="inline-flex items-center gap-1.5 text-sm text-foreground/50 hover:text-foreground mb-5">
            <ArrowLeft className="w-4 h-4" /> Practices
          </button>
          <h2 className="text-2xl font-semibold text-foreground mb-2">Memory verses</h2>
          <p className="text-foreground/55 leading-relaxed max-w-xl">
            “I have hidden Your word in my heart that I might not sin against You” (Psalm 119:11). A verse at a time, a couple of minutes a day. Each one comes back just before it fades.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" disabled={!due.length} onClick={() => setPlaying(true)} className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background hover:opacity-90 disabled:opacity-40">
              {due.length ? `Practice now · ${due.length} today` : learning.length ? 'Nothing due today' : 'Choose a verse below to begin'}
            </button>
            <button
              type="button"
              disabled={added}
              onClick={() => {
                setPlace(practice, 'daily');
                setAdded(true);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-foreground/15 px-4 py-2 text-sm text-foreground/70 hover:bg-foreground/[0.05] disabled:opacity-60"
            >
              {added ? <Check className="size-4" /> : <Plus className="size-4" />} {added ? 'In your practices' : 'Add to your practices'}
            </button>
          </div>

          {learning.length > 0 && (
            <section className="mt-10">
              <p className="text-xs uppercase tracking-[0.18em] text-foreground/45 mb-3">Your verses</p>
              <ul className="flex flex-col gap-1">
                {learning.map(l => (
                  <li key={l.id} className="flex items-start gap-3 rounded-2xl px-4 py-3 hover:bg-foreground/[0.03]">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[15px] font-medium text-foreground/85">{l.reference}</span>
                      <span className="line-clamp-2 font-serif text-[15px] leading-relaxed text-foreground/60">{l.text}</span>
                      <span className="mt-1 text-[12px] text-foreground/45">{l.stage >= LEARNED_STAGE ? 'Hidden in your heart' : `Learning · step ${l.stage + 1} of ${LEARNED_STAGE}`}</span>
                    </span>
                    <button type="button" onClick={() => removeMemoryVerse(l.id)} aria-label={`Remove ${l.reference}`} className="shrink-0 text-foreground/35 hover:text-foreground">
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-10">
            <p className="text-xs uppercase tracking-[0.18em] text-foreground/45 mb-3">Choose a verse</p>
            <div className="mb-4 flex flex-wrap gap-2">
              {(['all', ...ALL_AREAS] as const).map(a => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setArea(a)}
                  className={`rounded-full px-3 py-1.5 text-[13px] transition-colors ${area === a ? 'bg-foreground text-background' : 'border border-foreground/12 text-foreground/70 hover:bg-foreground/[0.05]'}`}
                >
                  {a === 'all' ? 'All' : AREAS[a].name}
                </button>
              ))}
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {choices.map(m => (
                <li key={m.id} className="flex flex-col rounded-2xl border border-border/40 bg-foreground/[0.02] px-4 py-4">
                  <span className="text-[12px] text-foreground/45">{m.theme}</span>
                  <span className="mt-1 font-serif text-[16px] leading-relaxed text-foreground/85">{m.text}</span>
                  <span className="mt-2 flex items-center justify-between">
                    <span className="text-[13px] text-foreground/55">{m.reference}</span>
                    <button
                      type="button"
                      disabled={ids.has(m.id)}
                      onClick={() => addMemoryVerse(m)}
                      className="inline-flex items-center gap-1 rounded-full border border-foreground/15 px-3 py-1 text-xs text-foreground/70 hover:bg-foreground/[0.05] disabled:border-transparent disabled:text-hl-green"
                    >
                      {ids.has(m.id) ? <Check className="size-3.5" /> : <Plus className="size-3.5" />} {ids.has(m.id) ? 'Learning' : 'Learn this'}
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      {playing && <MemoryPlayer onClose={() => setPlaying(false)} />}
    </div>
  );
}
