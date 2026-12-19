import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookmarkPlus, BookOpen, Check, Headphones, Loader2, Pause, Share2, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { saveMoment, shareMoment } from '@/lib/timewalk/moment';
import { fetchPassage, type BibleReference } from '@/lib/bibleApi';
import type { Era } from '@/lib/timewalk/eras';
import type { Find } from '@/lib/timewalk/archaeology';
import type { ArtImage, Photo } from '@/lib/timewalk/data';
import type { SceneFeel, StagePlace, Soundscape } from '@/lib/timewalk/stage';
import { getScene, savedScene, sceneVoice, type SceneText } from '@/lib/timewalk/scenes';
import { panAmbient, playAmbient, setSoundOn, soundOn } from '@/lib/sound/ambient';
import { FindCard } from '@/components/timewalk/FindCard';
import { PhotoCredit } from '@/components/timewalk/PhotoViewer';
import { NightSky } from './NightSky';
import { VoiceCard } from '@/components/timewalk/VoiceCard';
import type { OutsideVoice } from '@/lib/timewalk/voices';
import { friendlyError } from '@/lib/aiRequest';
import { TryAgainNote } from '@/components/ui/try-again-note';

const placeName = (n: string) => n.replace(/\s*\([^)]*\)\s*$/, '');

/** The light of the hour, and the color of the season, laid over the photo */
const LIGHT: Record<string, string> = {
  dawn: 'linear-gradient(to bottom, rgba(255,170,130,.28), rgba(120,90,140,.10) 45%, rgba(10,8,20,.55))',
  day: 'linear-gradient(to bottom, rgba(255,240,210,.06), rgba(0,0,0,0) 40%, rgba(0,0,0,.55))',
  dusk: 'linear-gradient(to bottom, rgba(255,140,80,.30), rgba(140,60,90,.18) 50%, rgba(10,6,14,.65))',
  night: 'linear-gradient(to bottom, rgba(10,20,50,.55), rgba(5,10,25,.7))',
};
const SEASON_FILTER: Record<string, string> = {
  spring: 'saturate(1.08) hue-rotate(-4deg)',
  summer: 'saturate(1.05) brightness(1.06) sepia(.08)',
  autumn: 'sepia(.18) saturate(1.1)',
  winter: 'saturate(.75) brightness(.92) hue-rotate(6deg)',
};

/** The verse in short phrases, to appear one after another */
function phrases(text: string): string[] {
  const parts = text.split(/(?<=[.;:!?,—])\s+/);
  const out: string[] = [];
  let cur = '';
  for (const p of parts) {
    cur = cur ? `${cur} ${p}` : p;
    if (cur.split(' ').length >= 6) {
      out.push(cur);
      cur = '';
    }
  }
  if (cur) out.push(cur);
  return out;
}

/**
 * "Be there": one moment, full screen. The place as it is today (slowly panning, in the light of the
 * hour and the color of the season) or the real night sky over it; the verse appearing phrase by
 * phrase; Sophia's picture of the setting (and its voice); what has been found there, and how artists
 * have imagined it. Imagined parts are labeled.
 */
export function SceneView({
  place,
  title,
  verseRef,
  feel,
  era,
  eraYear,
  eraSound,
  photo,
  art,
  finds,
  findImages,
  voices = [],
  onClose,
  onOpenBible,
}: {
  /** Ancient voices outside the Bible that speak to this moment */
  voices?: OutsideVoice[];
  place: StagePlace;
  title: string;
  verseRef: BibleReference & { label: string };
  feel: SceneFeel;
  era: Era;
  /** The year to set the sky in (negative = BC) */
  eraYear: number;
  eraSound: Soundscape;
  photo?: Photo;
  art?: ArtImage;
  finds: Find[];
  findImages: Record<string, Photo>;
  onClose: () => void;
  onOpenBible: (ref: BibleReference) => void;
}) {
  const time = feel.time ?? 'day';
  const [text, setText] = useState<string | null>(null);
  const [shown, setShown] = useState(0);
  const [scene, setScene] = useState<SceneText | null | undefined>(() => savedScene(place.id, verseRef, time, feel.season));
  const [sceneError, setSceneError] = useState<string | null>(null);
  const [sound, setSound] = useState(soundOn());
  const [voice, setVoice] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'error'>('idle');
  const audio = useRef<HTMLAudioElement | null>(null);
  const [kept, setKept] = useState<'saved' | 'shared' | 'downloaded' | 'busy' | null>(null);
  const moment = () => ({ title, place: placeName(place.name), era: era.scholarly, verseLabel: verseRef.label, verse: text ?? '', setting: scene?.setting, photoUrl: photo?.large, photoCredit: photo ? `Photo: ${photo.author} · ${photo.license} · Wikimedia Commons` : undefined, night: time === 'night' });

  // The verse
  useEffect(() => {
    let live = true;
    fetchPassage({ book: verseRef.book, chapter: verseRef.chapter, verse: verseRef.verse, ...(verseRef.endVerse ? { endVerse: verseRef.endVerse } : {}) }, { translation: 'BSB' })
      .then(p => {
        const last = verseRef.endVerse ?? verseRef.verse;
        const vs = p.verses.filter(v => !verseRef.verse || (v.number >= verseRef.verse && v.number <= (last ?? verseRef.verse)));
        if (live) setText(vs.map(v => v.text.trim()).join(' '));
      })
      .catch(() => live && setText(''));
    return () => {
      live = false;
    };
  }, [verseRef.book, verseRef.chapter, verseRef.verse, verseRef.endVerse]);
  const lines = useMemo(() => (text ? phrases(text) : []), [text]);
  useEffect(() => {
    if (!lines.length) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return setShown(lines.length);
    setShown(1);
    const t = window.setInterval(() => setShown(n => (n >= lines.length ? (window.clearInterval(t), n) : n + 1)), 1700);
    return () => window.clearInterval(t);
  }, [lines]);

  // Sophia's picture of the setting (written once per scene, then shared)
  const [sceneAttempt, setSceneAttempt] = useState(0);
  useEffect(() => {
    if (scene) return;
    let live = true;
    getScene({ place, title, ref: verseRef, era: { name: era.name, dates: era.scholarly }, time, season: feel.season })
      .then(s => live && setScene(s))
      .catch(e => live && (setScene(null), setSceneError(friendlyError(e, 'Sophia couldn’t set this scene just now. Please try again.'))));
    return () => {
      live = false;
    };
  }, [sceneAttempt]); // eslint-disable-line react-hooks/exhaustive-deps

  // The soundscape, drifting left and right with the camera
  useEffect(() => {
    if (!sound) return;
    playAmbient(time === 'night' ? 'night' : feel.sound ?? eraSound);
    const start = performance.now();
    const t = window.setInterval(() => panAmbient(Math.sin((performance.now() - start) / 9000)), 500);
    return () => window.clearInterval(t);
  }, [sound]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => audio.current?.pause(), []);

  const playVoice = async () => {
    if (!scene) return;
    if (audio.current && voice === 'playing') return audio.current.pause(), setVoice('paused');
    if (audio.current && voice === 'paused') return void audio.current.play().then(() => setVoice('playing'));
    setVoice('loading');
    try {
      const url = await sceneVoice(scene.key);
      const a = new Audio(url);
      audio.current = a;
      a.onended = () => setVoice('idle');
      await a.play();
      setVoice('playing');
    } catch {
      setVoice('error');
    }
  };

  const night = time === 'night';
  return (
    <div className="fixed inset-0 z-[70] overflow-hidden bg-black font-sans text-[#f3e7d3] animate-in fade-in duration-700" role="dialog" aria-label={`Be there: ${title}`}>
      {/* The place, or the sky over it */}
      {night ? (
        <NightSky moment={{ year: eraYear, month: 4, day: 1, localHour: 22, lat: place.lat, lng: place.lng }} />
      ) : photo ? (
        <div className="absolute inset-0">
          <img
            src={photo.full || photo.large}
            alt={photo.alt}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ animation: 'tw-kenburns 38s ease-in-out infinite alternate', filter: feel.season ? SEASON_FILTER[feel.season] : undefined }}
          />
          <div className="absolute inset-0" style={{ background: LIGHT[time] }} />
        </div>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-b from-[#2a2016] to-black" />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40" />
      <style>{`@keyframes tw-words-in { from { opacity: 0 } to { opacity: 1 } } @keyframes tw-kenburns { from { transform: scale(1.06) translate3d(-1.5%, 0, 0) } to { transform: scale(1.16) translate3d(1.5%, -1%, 0) } } @media (prefers-reduced-motion: reduce) { [style*="tw-kenburns"] { animation: none !important } }`}</style>

      {/* Top bar */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 pt-4">
        <button type="button" onClick={onClose} className="inline-flex items-center gap-2 rounded-full bg-black/45 px-4 py-2 text-sm hover:bg-black/65">
          <ArrowLeft className="h-4 w-4" /> Back to the map
        </button>
        <button
          type="button"
          onClick={() => {
            const next = !sound;
            setSound(next);
            setSoundOn(next);
            if (!next) import('@/lib/sound/ambient').then(m => m.stopAmbient());
          }}
          aria-pressed={sound}
          className="inline-flex items-center gap-2 rounded-full bg-black/45 px-4 py-2 text-sm hover:bg-black/65"
        >
          {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />} {sound ? 'Sound on' : 'Sound off'}
        </button>
      </div>

      {/* At night the sky shows on its own for a moment before the words */}
      <div className="absolute inset-0 overflow-y-auto" style={night ? { animation: 'tw-words-in 1.6s ease 2.6s both' } : undefined}>
        <div className="mx-auto flex min-h-full max-w-6xl flex-col justify-end gap-8 px-6 pb-12 pt-28 lg:flex-row lg:items-end lg:px-12">
          {/* The moment */}
          <div className="max-w-2xl flex-1">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#f3e7d3]/70">
              {placeName(place.name)} · {era.scholarly}
            </p>
            <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">{title}</h1>
            <blockquote className="mt-6 min-h-[5rem] font-scripture text-xl leading-relaxed sm:text-2xl">
              {lines.map((l, i) => (
                <span key={i} className={`transition-opacity duration-1000 ${i < shown ? 'opacity-100' : 'opacity-0'}`}>
                  {l}{' '}
                </span>
              ))}
            </blockquote>
            <button type="button" onClick={() => onOpenBible(verseRef)} className="mt-3 inline-flex items-center gap-1.5 text-sm text-[#f5dfb8]/85 underline-offset-4 hover:underline">
              <BookOpen className="h-3.5 w-3.5" /> {verseRef.label} · read it in context
            </button>
            {/* Keep this moment */}
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!text || kept === 'saved'}
                onClick={() => (saveMoment(moment()), setKept('saved'))}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs hover:bg-white/20 disabled:opacity-60"
              >
                {kept === 'saved' ? <Check className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />} {kept === 'saved' ? 'Saved to your journal' : 'Save to journal'}
              </button>
              <button
                type="button"
                disabled={!text || kept === 'busy'}
                onClick={async () => {
                  setKept('busy');
                  try {
                    setKept(await shareMoment(moment()));
                  } catch {
                    setKept(null);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs hover:bg-white/20 disabled:opacity-60"
              >
                {kept === 'busy' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Share2 className="h-3.5 w-3.5" />}
                {kept === 'downloaded' ? 'Card downloaded' : kept === 'shared' ? 'Shared' : 'Share as a card'}
              </button>
            </div>

          </div>

          {/* What's been found here, and how it's been imagined */}
          <aside className="w-full space-y-4 lg:w-[400px] lg:shrink-0">
            {/* Sophia's picture of the setting */}
            <section className="rounded-3xl border border-white/10 bg-black/50 p-5 backdrop-blur-sm">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#f3e7d3]/55">
                  <Sparkles className="h-3 w-3" /> A picture of the setting · by Sophia
                </p>
                {scene && (
                  <button type="button" onClick={playVoice} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20" aria-label={voice === 'playing' ? 'Pause Sophia' : 'Listen to Sophia'}>
                    {voice === 'loading' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : voice === 'playing' ? <Pause className="h-3.5 w-3.5" /> : <Headphones className="h-3.5 w-3.5" />}
                    {voice === 'loading' ? 'Preparing…' : voice === 'playing' ? 'Pause' : voice === 'error' ? 'Try again' : 'Listen'}
                  </button>
                )}
              </div>
              {scene ? (
                <>
                  <p className="mt-3 text-[16px] leading-relaxed text-[#f3e7d3]/90">{scene.setting}</p>
                  {scene.facts.length > 0 && (
                    <dl className="mt-4 grid gap-2 sm:grid-cols-3">
                      {scene.facts.map(f => (
                        <div key={f.label} className="rounded-2xl bg-white/[0.06] px-3 py-2">
                          <dt className="text-[10px] uppercase tracking-[0.16em] text-[#f3e7d3]/50">{f.label}</dt>
                          <dd className="mt-0.5 text-xs leading-snug text-[#f3e7d3]/80">{f.text}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </>
              ) : scene === null ? (
                <TryAgainNote
                  tone="dark"
                  className="mt-1"
                  message={sceneError ?? 'Sophia couldn’t set this scene just now. Please try again.'}
                  onRetry={() => {
                    setSceneError(null);
                    setScene(undefined);
                    setSceneAttempt(a => a + 1);
                  }}
                />
              ) : (
                <div className="mt-3 space-y-2">
                  <div className="h-3.5 w-full animate-pulse rounded bg-white/10" />
                  <div className="h-3.5 w-11/12 animate-pulse rounded bg-white/10" />
                  <div className="h-3.5 w-3/4 animate-pulse rounded bg-white/10" />
                </div>
              )}
              <p className="mt-4 text-[11px] leading-relaxed text-[#f3e7d3]/45">
                {night ? 'The stars are real: their positions are calculated for this place on a spring night in that era. ' : ''}
                {feel.why ? `${feel.why} ` : ''}
                The description imagines the setting from what is known of the land and the time; it is not part of Scripture.
              </p>
            </section>

            {art && (
              <figure className="overflow-hidden rounded-3xl border border-white/10 bg-black/50">
                <img src={art.large || art.thumb} alt={art.alt} loading="lazy" className="max-h-56 w-full object-cover" />
                <figcaption className="px-4 py-3 text-xs text-[#f3e7d3]/70">
                  <span className="block text-[10px] uppercase tracking-[0.16em] text-[#f3e7d3]/45">{art.kind === 'art' ? 'How an artist imagined it' : 'From the museum'}</span>
                  {art.caption}
                  {art.artist ? ` · ${art.artist}${art.date ? `, ${art.date}` : ''}` : ''}
                </figcaption>
              </figure>
            )}
            {voices.length > 0 && (
              <div className="space-y-3">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#f3e7d3]/55">Outside the Bible</p>
                {voices.slice(0, 2).map(v => (
                  <VoiceCard key={v.id} voice={v} photo={v.findId ? findImages[v.findId] : undefined} onGoTo={onOpenBible} dark />
                ))}
              </div>
            )}
            {finds.length > 0 && (
              <div className="space-y-3 text-foreground">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#f3e7d3]/55">Found from this time</p>
                {finds.slice(0, 2).map(f => (
                  <FindCard key={f.id} find={f} photo={findImages[f.id]} onGoTo={onOpenBible} compact />
                ))}
              </div>
            )}
            {!night && photo && <PhotoCredit photo={photo} className="text-[10px] text-[#f3e7d3]/45" prefix={`${placeName(place.name)} today · `} />}
          </aside>
        </div>
      </div>
    </div>
  );
}
