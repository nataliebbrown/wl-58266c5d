import { Quote } from 'lucide-react';
import type { BibleReference } from '@/lib/bibleApi';
import type { OutsideVoice } from '@/lib/timewalk/voices';
import type { Photo } from '@/lib/timewalk/data';
import { DraftBadge } from './FindCard';

/** A voice from outside the Bible: an ancient inscription or historian naming the same people and events */
export function VoiceCard({ voice, photo, onGoTo, dark = false }: { voice: OutsideVoice; photo?: Photo; onGoTo: (ref: BibleReference) => void; dark?: boolean }) {
  const ink = dark ? 'text-[#f3e7d3]' : 'text-foreground';
  return (
    <article className={`overflow-hidden rounded-2xl border ${dark ? 'border-white/10 bg-black/40' : 'border-border/30 bg-card/40'}`}>
      <div className="flex gap-3 p-4">
        {photo && <img src={photo.thumb} alt={photo.alt} loading="lazy" className="h-20 w-16 shrink-0 rounded-lg object-cover" />}
        <div className="min-w-0 flex-1">
          <p className={`text-[10px] uppercase tracking-[0.16em] ${dark ? 'text-[#f3e7d3]/50' : 'text-foreground/45'}`}>
            {voice.source} · {voice.date}
            {!voice.reviewed && <DraftBadge />}
          </p>
          <blockquote className={`mt-1.5 flex gap-1.5 font-serif text-[15px] italic leading-snug ${ink}`}>
            <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-40" aria-hidden />
            <span>{voice.quote}</span>
          </blockquote>
          <p className={`mt-1 text-[10.5px] ${dark ? 'text-[#f3e7d3]/40' : 'text-foreground/40'}`}>{voice.translation}</p>
          <p className={`mt-2 text-[13px] leading-relaxed ${dark ? 'text-[#f3e7d3]/75' : 'text-foreground/70'}`}>{voice.note}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {voice.refs.map(r => (
              <button key={r.label} type="button" onClick={() => onGoTo(r.ref)} className={`rounded-full border px-2 py-0.5 text-[11px] transition-colors ${dark ? 'border-white/20 text-[#f3e7d3]/70 hover:bg-white/10' : 'border-border/50 text-foreground/65 hover:bg-foreground/[0.04]'}`}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
