import { Ruler } from 'lucide-react';
import type { BibleReference } from '@/lib/bibleApi';
import type { ScaleFact } from '@/lib/timewalk/scale';
import { DraftBadge } from './FindCard';

/** The story's sizes, distances and money, in everyday terms */
export function ScaleCards({ facts, onGoTo, dark = false }: { facts: ScaleFact[]; onGoTo: (ref: BibleReference) => void; dark?: boolean }) {
  const sub = dark ? 'text-[#f3e7d3]/50' : 'text-foreground/45';
  const body = dark ? 'text-[#f3e7d3]/80' : 'text-foreground/75';
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {facts.map(f => (
        <article key={f.id} className={`rounded-2xl border p-4 ${dark ? 'border-white/10 bg-black/35' : 'border-border/30 bg-card/40'}`}>
          <p className={`flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] ${sub}`}>
            <Ruler className="h-3 w-3" /> {f.what}
            {!f.reviewed && <DraftBadge />}
          </p>
          <p className={`mt-1.5 font-serif text-lg leading-snug ${dark ? 'text-[#f3e7d3]' : 'text-foreground/90'}`}>{f.measure}</p>
          <p className={`mt-1 text-[13px] leading-relaxed ${body}`}>{f.like}</p>
          {f.caveat && <p className={`mt-1.5 text-[11px] ${sub}`}>{f.caveat}</p>}
          <div className="mt-2 flex flex-wrap gap-1">
            {f.refs.map(r => (
              <button key={r.label} type="button" onClick={() => onGoTo(r.ref)} className={`rounded-full border px-2 py-0.5 text-[11px] ${dark ? 'border-white/20 text-[#f3e7d3]/70 hover:bg-white/10' : 'border-border/50 text-foreground/65 hover:bg-foreground/[0.04]'}`}>
                {r.label}
              </button>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
