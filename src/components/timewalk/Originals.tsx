import { useEffect, useState } from 'react';
import { Box, ExternalLink, Volume2, X } from 'lucide-react';
import type { BibleReference } from '@/lib/bibleApi';
import { sayName, voiceFor, type Artifact3D, type OriginalName } from '@/lib/timewalk/originals';
import { DraftBadge } from './FindCard';

/** Names in the original languages: the letters, how to say them, what they mean, and (where the device can) hear them */
export function OriginalNames({ names, onGoTo, dark = false }: { names: OriginalName[]; onGoTo: (ref: BibleReference) => void; dark?: boolean }) {
  // Voices load a moment after the page does
  const [, setVoicesReady] = useState(0);
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const on = () => setVoicesReady(n => n + 1);
    window.speechSynthesis.addEventListener('voiceschanged', on);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', on);
  }, []);
  const sub = dark ? 'text-[#f3e7d3]/50' : 'text-foreground/45';
  const anyVoice = names.some(n => voiceFor(n.lang));
  return (
    <div>
      <div className={`grid gap-2 ${dark ? '' : 'sm:grid-cols-2'}`}>
        {names.map(n => (
          <article key={n.id} className={`flex items-start gap-3 rounded-2xl border p-3.5 ${dark ? 'border-white/10 bg-black/35' : 'border-border/30 bg-card/40'}`}>
            <div className="min-w-0 flex-1">
              <p className={`text-[10px] uppercase tracking-[0.16em] ${sub}`}>
                {n.english} · {n.lang === 'el' ? 'Greek' : n.lang === 'arc' ? 'Aramaic' : 'Hebrew'}
                {!n.reviewed && <DraftBadge />}
              </p>
              <p className={`mt-1 font-serif text-2xl leading-tight ${dark ? 'text-[#f3e7d3]' : 'text-foreground/90'}`} dir={n.lang === 'el' ? 'ltr' : 'rtl'} lang={n.lang === 'el' ? 'el' : 'he'}>
                {n.original}
              </p>
              <p className={`mt-1 text-sm ${dark ? 'text-[#f3e7d3]/80' : 'text-foreground/75'}`}>
                <span className="italic">{n.translit}</span> · <span className="tracking-wide">{n.sayIt}</span>
              </p>
              <p className={`mt-1 text-xs leading-relaxed ${dark ? 'text-[#f3e7d3]/65' : 'text-foreground/60'}`}>{n.meaning}</p>
              <button type="button" onClick={() => onGoTo(n.ref.ref)} className={`mt-1.5 text-[11px] underline-offset-2 hover:underline ${sub}`}>
                {n.ref.label}
              </button>
            </div>
            {voiceFor(n.lang) && (
              <button type="button" onClick={() => sayName(n)} aria-label={`Hear ${n.english}`} className={`flex size-9 shrink-0 items-center justify-center rounded-full ${dark ? 'bg-white/10 hover:bg-white/20' : 'bg-foreground/[0.06] hover:bg-foreground/10'}`}>
                <Volume2 className="h-4 w-4" />
              </button>
            )}
          </article>
        ))}
      </div>
      <p className={`mt-2 text-[11px] ${sub}`}>
        {anyVoice ? 'Heard with your device’s Hebrew or Greek voice: modern pronunciation. No one knows exactly how these were spoken then; the sound-outs follow common scholarly pronunciation.' : 'The sound-outs follow common scholarly pronunciation. (Your device has no Hebrew or Greek voice to read them aloud.)'}
      </p>
    </div>
  );
}

/** An object to hold: a 3D scan in Sketchfab's viewer, credited as its license requires */
export function ArtifactViewer({ artifact, onGoTo, dark = false }: { artifact: Artifact3D; onGoTo: (ref: BibleReference) => void; dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const page = `https://sketchfab.com/3d-models/${artifact.sketchfabId}`;
  return (
    <article className={`rounded-2xl border p-4 ${dark ? 'border-white/10 bg-black/35 text-[#f3e7d3]' : 'border-border/30 bg-card/40'}`}>
      <p className={`flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] ${dark ? 'text-[#f3e7d3]/50' : 'text-foreground/45'}`}>
        <Box className="h-3 w-3" /> Hold it in 3D
        {!artifact.reviewed && <DraftBadge />}
      </p>
      <p className="mt-1 font-serif text-lg leading-snug">{artifact.title}</p>
      <p className={`mt-1 text-[13px] leading-relaxed ${dark ? 'text-[#f3e7d3]/75' : 'text-foreground/70'}`}>{artifact.what}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {artifact.refs.map(x => (
          <button key={x.label} type="button" onClick={() => onGoTo(x.ref)} className={`rounded-full border px-2 py-0.5 text-[11px] ${dark ? 'border-white/20 hover:bg-white/10' : 'border-border/50 hover:bg-foreground/[0.04]'}`}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setOpen(true)} className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${dark ? 'bg-[#f5dfb8] text-[#1a140e]' : 'bg-foreground text-background'}`}>
          <Box className="h-3.5 w-3.5" /> Turn it in your hands
        </button>
        <a href={page} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs ${dark ? 'border-white/20 hover:bg-white/10' : 'border-border/50 hover:bg-foreground/[0.04]'}`}>
          <ExternalLink className="h-3.5 w-3.5" /> On a phone: see it in your room (AR)
        </a>
      </div>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4 animate-in fade-in" role="dialog" aria-label={artifact.title} onClick={() => setOpen(false)}>
          <div className="relative w-full max-w-4xl" onClick={e => e.stopPropagation()}>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute -top-11 right-0 flex size-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
              <X className="h-4 w-4" />
            </button>
            <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-black">
              <iframe title={artifact.title} src={`https://sketchfab.com/models/${artifact.sketchfabId}/embed?autostart=1&ui_theme=dark&ui_infos=0&ui_watermark=1`} className="h-full w-full" allow="autoplay; fullscreen; xr-spatial-tracking" allowFullScreen />
            </div>
            <p className="mt-2 text-xs text-white/60">
              3D model: “{artifact.modelTitle}” by {artifact.author} on Sketchfab ·{' '}
              <a href={artifact.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">
                {artifact.license}
              </a>
            </p>
          </div>
        </div>
      )}
    </article>
  );
}
