// ============ The + on a practice: just this week, every week, or every day ============

import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { Practice } from '@/lib/today/practices';
import { PLACE_LABEL, PLACE_SHORT, placeOf, placesFor, setPlace } from '@/lib/wholeness/plan';

export function PlaceMenu({ practice, tone = 'page', onChange }: { practice: Practice; tone?: 'page' | 'home'; onChange?: () => void }) {
  const [open, setOpen] = useState(false);
  const place = placeOf(practice);
  const home = tone === 'home';
  const choose = (p: Parameters<typeof setPlace>[1]) => {
    setPlace(practice, p);
    setOpen(false);
    onChange?.();
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {place ? (
          <button
            type="button"
            aria-label={`${practice.name}: ${PLACE_LABEL[place]}. Change`}
            className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[12px] font-medium transition-colors ${
              home ? 'bg-white/15 text-white hover:bg-white/25' : 'bg-hl-green/15 text-hl-green hover:bg-hl-green/25'
            }`}
          >
            <Check className="size-3.5" /> {PLACE_SHORT[place]}
          </button>
        ) : (
          <button
            type="button"
            aria-label={`Add ${practice.name} to your practices`}
            className={`flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
              home ? 'border-white/30 text-white/80 hover:bg-white/10' : 'border-foreground/15 text-foreground/60 hover:bg-foreground/[0.05] hover:text-foreground'
            }`}
          >
            <Plus className="size-4" />
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 rounded-2xl p-1.5">
        <p className="px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-foreground/45">Add to your practices</p>
        {placesFor(practice).map(p => (
          <button
            key={p}
            type="button"
            onClick={() => choose(p)}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[14px] text-foreground/85 hover:bg-foreground/[0.05]"
          >
            {PLACE_LABEL[p]}
            {place === p && <Check className="size-4 text-hl-green" />}
          </button>
        ))}
        {place && (
          <button type="button" onClick={() => choose(null)} className="mt-0.5 w-full rounded-xl border-t border-foreground/[0.06] px-3 py-2 text-left text-[13px] text-foreground/55 hover:bg-foreground/[0.05] hover:text-foreground">
            Remove from your practices
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
