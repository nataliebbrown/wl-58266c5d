// ============ TimeWalk on Home: where to go today ============
//
// One place to visit, chosen from what you've been doing (src/lib/timewalk/suggest.ts): carry on with
// a visit you left part-way, be there for something you've been reading, or a tour of the day.

import { useEffect, useState } from 'react';
import { useExperience } from '@/lib/experience';
import { useNavigate } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { getPlacePhotos, type Photo } from '@/lib/timewalk/data';
import { getStagePlaces } from '@/lib/timewalk/stage';
import { suggestVisit, type Go, type Suggestion } from '@/lib/timewalk/suggest';
import { CardHeading } from './HomeCards';
import { TYPE, type HomeTheme } from './homeTheme';

const PILL: Record<Suggestion['kind'], string> = { continue: 'Continue your visit', reading: 'From your reading', tour: 'Tour of the day' };
const placeName = (n: string) => n.replace(/\s*\([^)]*\)\s*$/, '');

export function HomeTimeWalk({ theme }: { theme: HomeTheme }) {
  const navigate = useNavigate();
  // A hard season: no counting
  const { gentle } = useExperience();
  const [s, setS] = useState<(Suggestion & { place?: string; photo?: Photo }) | null>(null);

  useEffect(() => {
    let live = true;
    const load = async () => {
      const next = await suggestVisit().catch(() => null);
      if (!next || !live) return setS(null);
      const [places, photos] = await Promise.all([getStagePlaces(), getPlacePhotos().catch(() => ({}) as Record<string, Photo>)]);
      if (!live) return;
      setS({ ...next, place: next.placeId ? placeName(places.get(next.placeId)?.name ?? '') : undefined, photo: next.placeId ? photos[next.placeId] : undefined });
    };
    load();
    window.addEventListener('focus', load);
    return () => {
      live = false;
      window.removeEventListener('focus', load);
    };
  }, []);

  if (!s) return null;
  const showProgress = !gentle && s.progress && s.progress.total > 0;
  const r = theme.reading;
  const go = (g: Go) => navigate('/timewalk', { state: { moment: g } });
  const where = [s.place, s.eraName].filter(Boolean).join(' · ');

  return (
    <section data-testid="home-timewalk" className="flex w-full flex-col gap-5 overflow-hidden rounded-[28px] border px-[30px] pb-7 pt-[30px] max-sm:px-5" style={{ background: r.bg, borderColor: theme.card.border }}>
      <CardHeading theme={theme} gap={16} icon={<Clock size={22} strokeWidth={1.55} color={r.icon} />} title="TimeWalk" pill={PILL[s.kind]} />
      <div className="flex w-full items-start gap-5 max-sm:flex-col">
        {s.photo && (
          <figure className="w-[168px] shrink-0 max-sm:w-full">
            <img src={s.photo.thumb} alt={s.photo.alt || s.place || ''} loading="lazy" className="aspect-[4/3] w-full rounded-[16px] object-cover max-sm:aspect-[16/9]" />
            <figcaption className="mt-1 truncate text-[10px] opacity-60" style={{ color: theme.card.title }} title={`${s.photo.author} · ${s.photo.license}`}>
              Photo: {s.photo.author} · {s.photo.license}
            </figcaption>
          </figure>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-white">
          <p className={TYPE.title}>{s.title}</p>
          <p className={`${TYPE.body} opacity-80`}>
            {where}
            {s.refLabel ? ` · ${s.refLabel}` : ''}
          </p>
          <p className={`${TYPE.small} opacity-70`}>{s.why}</p>
          {showProgress && s.progress && (
            <div className="mt-2 flex items-center gap-3">
              <div className="relative h-1 flex-1 overflow-hidden rounded-[2px]" style={{ background: r.track }} role="progressbar" aria-label="Moments visited" aria-valuenow={s.progress.seen} aria-valuemin={0} aria-valuemax={s.progress.total}>
                <div className="absolute inset-y-0 left-0 rounded-[2px]" style={{ width: `${Math.min(100, (s.progress.seen / s.progress.total) * 100)}%`, background: r.fill }} />
              </div>
              <span className={`${TYPE.small} shrink-0 opacity-70`}>
                {s.progress.seen} of {s.progress.total} moments
              </span>
            </div>
          )}
        </div>
      </div>
      <div className="flex w-full items-center gap-4 max-sm:flex-col max-sm:items-start">
        {s.also ? (
          <button type="button" onClick={() => go(s.also!.go)} className={`min-w-0 flex-1 text-left hover:underline ${TYPE.body} opacity-80`} style={{ color: theme.card.title }}>
            {s.also.label} ↗
          </button>
        ) : (
          <span className="flex-1" />
        )}
        <button type="button" onClick={() => go(s.go)} className={`flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-[22px] px-[26px] font-medium transition-opacity hover:opacity-90 ${TYPE.body}`} style={{ background: r.cta, color: r.ctaText }}>
          {s.kind === 'continue' ? 'Continue your visit ↗' : 'Be there ↗'}
        </button>
      </div>
    </section>
  );
}
