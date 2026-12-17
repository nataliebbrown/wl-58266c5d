// ============ "Bring this to your group": the questions at the end of a teaching step ============

import { useState } from 'react';
import { Check, Copy, Share, Users } from 'lucide-react';
import { groupText, type GroupStep } from '@/lib/teaching/group';

export function GroupQuestions({ group, label, part, leading }: { group: GroupStep; label: string; part: string; leading: boolean }) {
  const [done, setDone] = useState<'copied' | null>(null);
  const text = groupText(label, part, group, leading);
  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ title: `${label}: questions for the group`, text });
      throw new Error('no share');
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      await navigator.clipboard?.writeText(text).catch(() => null);
      setDone('copied');
      window.setTimeout(() => setDone(null), 1800);
    }
  };
  return (
    <section data-testid="group-questions" className="mt-6 rounded-2xl border border-foreground/10 bg-foreground/[0.025] p-4 font-sans">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/55">
          <Users className="h-3.5 w-3.5" /> Bring this to your group
        </p>
        <button type="button" onClick={share} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] text-foreground/60 hover:bg-foreground/[0.06] hover:text-foreground">
          {done ? <Check className="h-3.5 w-3.5" /> : typeof navigator !== 'undefined' && 'share' in navigator ? <Share className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {done ? 'Copied' : 'Share'}
        </button>
      </div>
      <ol className="mt-2.5 space-y-2">
        {group.questions.map((q, i) => (
          <li key={i} className="flex gap-2.5 text-[14px] leading-relaxed text-foreground/80">
            <span className="mt-px text-[12px] font-semibold text-foreground/40">{i + 1}</span>
            {q}
          </li>
        ))}
      </ol>
      {leading && group.leader && <p className="mt-3 border-t border-foreground/[0.08] pt-2.5 text-[12px] leading-relaxed text-foreground/55"><span className="font-medium text-foreground/70">For you, leading: </span>{group.leader}</p>}
    </section>
  );
}
