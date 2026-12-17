// ============ "Teach this": the outline, to teach from ============

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Copy, Loader2, NotebookPen } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useDarkMode } from '@/components/layout/DarkModeContext';
import { getOutline, outlineMarkdown, type Outline } from '@/lib/teaching/outline';
import type { Teaching } from '@/lib/teaching/types';
import { saveGeneralJournalEntry } from '@/lib/journalStorage';

export function TeachOutline({ t, onClose }: { t: Teaching; onClose: () => void }) {
  const navigate = useNavigate();
  const isDark = useDarkMode();
  const [o, setO] = useState<Outline | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<'copied' | 'saved' | null>(null);
  useEffect(() => {
    getOutline(t).then(setO).catch(e => setError((e as Error).message));
  }, [t]);
  const short = t.book === 'Psalms' ? 'Psalm' : t.book;
  const copy = async () => {
    if (!o) return;
    await navigator.clipboard?.writeText(outlineMarkdown(t, o).replace(/\*\*/g, '').replace(/^\*|\*$/gm, '')).catch(() => null);
    setDone('copied');
    window.setTimeout(() => setDone(null), 1800);
  };
  const keep = () => {
    if (!o) return;
    const id = `outline-${t.id}`;
    const now = new Date().toISOString();
    saveGeneralJournalEntry({ id, title: `Teaching ${t.label}`, text: outlineMarkdown(t, o), createdAt: now, updatedAt: now, format: 'md' });
    onClose();
    navigate('/journal', { state: { entryId: id } });
  };
  return (
    <Dialog open onOpenChange={x => !x && onClose()}>
      <DialogContent className={`${isDark ? 'dark' : ''} max-h-[88vh] max-w-2xl gap-0 overflow-y-auto p-0 sm:rounded-3xl`}>
        <div className="border-b border-foreground/[0.08] px-6 py-4 pr-12">
          <DialogTitle className="font-playfair text-[22px] font-normal">Teach this</DialogTitle>
          <DialogDescription className="text-[13px] text-foreground/55">An outline for a sermon or lesson on {t.label}, from Sophia’s teaching</DialogDescription>
        </div>
        <div className="px-6 py-5">
          {!o ? (
            <p className="flex items-center gap-2 text-[14px] text-foreground/55">{error ?? <><Loader2 className="h-4 w-4 animate-spin" /> Sophia is shaping the outline…</>}</p>
          ) : (
            <div className="space-y-5 text-[15px] leading-relaxed text-foreground/85">
              <section>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/45">The big idea</p>
                <p className="mt-1 font-scripture text-[18px] leading-8 text-foreground">{o.bigIdea}</p>
              </section>
              <ol className="space-y-3">
                {o.points.map((p, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-foreground/[0.07] text-[12px] font-semibold">{i + 1}</span>
                    <span>
                      <span className="font-medium text-foreground">{p.heading}</span> <span className="text-[13px] text-foreground/45">{short} {t.chapter}:{p.from}{p.to !== p.from ? `–${p.to}` : ''}</span>
                      <span className="mt-0.5 block text-[14px] text-foreground/70">{p.note}</span>
                    </span>
                  </li>
                ))}
              </ol>
              {[['What it shows about God', o.aboutGod], ['Application', o.application], ['To close', o.closing]].map(([h, x]) => (
                <section key={h}>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/45">{h}</p>
                  <p className="mt-1">{x}</p>
                </section>
              ))}
            </div>
          )}
        </div>
        {o && (
          <div className="flex justify-end gap-2 border-t border-foreground/[0.08] px-6 py-3">
            <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full border border-foreground/15 px-4 py-2 text-[13px] hover:bg-foreground/[0.05]">
              {done === 'copied' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {done === 'copied' ? 'Copied' : 'Copy'}
            </button>
            <button type="button" onClick={keep} className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background hover:opacity-90">
              <NotebookPen className="h-4 w-4" /> Keep in Journal
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
