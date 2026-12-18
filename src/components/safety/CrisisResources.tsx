// ============ Where to get help, now ============
//
// The same list everywhere help is offered: the crisis pop-up (Sophia) and the gentle card under
// private writing. US lines, plus one link that finds a local line in any country.

import { Globe, Phone, MessageCircle, ShieldAlert, HeartHandshake } from 'lucide-react';

const row =
  'flex items-center gap-3 rounded-xl border border-foreground/10 px-3.5 py-3 text-left transition-colors hover:bg-foreground/[0.04]';

export function CrisisResources({ abuse = false, compact = false }: { abuse?: boolean; compact?: boolean }) {
  const icon = 'size-4 shrink-0 text-foreground/70';
  const title = 'block text-[14px] font-medium text-foreground';
  const sub = 'block text-[12.5px] text-foreground/60';
  return (
    <div className={`flex flex-col ${compact ? 'gap-1.5' : 'gap-2'}`}>
      <a href="tel:911" className={`${row} border-red-500/30 bg-red-500/[0.06]`}>
        <ShieldAlert className="size-4 shrink-0 text-red-600 dark:text-red-400" />
        <span>
          <span className={title}>In immediate danger? Call 911</span>
          <span className={sub}>Or your local emergency number</span>
        </span>
      </a>
      <a href="tel:988" className={row}>
        <Phone className={icon} />
        <span>
          <span className={title}>988 Suicide &amp; Crisis Lifeline</span>
          <span className={sub}>Call or text 988, any time</span>
        </span>
      </a>
      {abuse && (
        <a href="tel:18007997233" className={row}>
          <HeartHandshake className={icon} />
          <span>
            <span className={title}>National Domestic Violence Hotline</span>
            <span className={sub}>Call 1-800-799-7233, or text START to 88788</span>
          </span>
        </a>
      )}
      <a href="sms:741741?body=HOME" className={row}>
        <MessageCircle className={icon} />
        <span>
          <span className={title}>Crisis Text Line</span>
          <span className={sub}>Text HOME to 741741</span>
        </span>
      </a>
      <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" className={row}>
        <Globe className={icon} />
        <span>
          <span className={title}>Outside the US?</span>
          <span className={sub}>findahelpline.com finds a free, confidential line near you</span>
        </span>
      </a>
    </div>
  );
}

/** Psalm 34:18 (BSB) */
export function NearToTheBrokenhearted() {
  return (
    <p className="font-spiritual text-[14px] italic leading-relaxed text-foreground/65">
      “The LORD is near to the brokenhearted; He saves the contrite in spirit.” <span className="not-italic text-[12px] text-foreground/45">Psalm 34:18</span>
    </p>
  );
}
