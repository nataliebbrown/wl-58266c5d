// ============ A minute to breathe (Home, in a hard season) ============
//
// Before anything else on a hard day: one breath prayer from Scripture, and a way to sit with it.

import { useNavigate } from 'react-router-dom';
import { Wind } from 'lucide-react';
import { MEDITATION_CATALOG } from '@/lib/meditation/catalog';
import { breathForToday } from '@/lib/home/comfort';
import { CardHeading } from './HomeCards';
import { TYPE, type HomeTheme } from './homeTheme';

/** `gentle`: for a hard season ("A minute to breathe"); otherwise a breath prayer to try (hands-on learners) */
export function HomeBreathe({ theme, gentle = true }: { theme: HomeTheme; gentle?: boolean }) {
  const navigate = useNavigate();
  const id = breathForToday();
  const verse = MEDITATION_CATALOG.flatMap(c => c.verses).find(v => v.id === id);
  if (!verse) return null;
  const r = theme.reading;
  const ref = `${verse.book === 'Psalms' ? 'Psalm' : verse.book} ${verse.chapter}:${verse.verse}`;
  return (
    <section data-testid="home-breathe" className="flex w-full flex-col gap-5 overflow-hidden rounded-[28px] border px-[30px] pb-7 pt-[30px] max-sm:px-5" style={{ background: r.bg, borderColor: theme.card.border }}>
      <CardHeading theme={theme} gap={16} icon={<Wind size={22} strokeWidth={1.55} color={r.icon} />} title={gentle ? 'A minute to breathe' : 'Try a breath prayer'} />
      <div className="flex w-full items-center gap-6 max-sm:flex-col max-sm:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-2 text-white">
          <p className={`${TYPE.small} uppercase tracking-[0.14em] opacity-70`}>Breathe in</p>
          <p className="font-scripture text-[20px] leading-snug">{verse.inhale}</p>
          <p className={`${TYPE.small} mt-1 uppercase tracking-[0.14em] opacity-70`}>Breathe out</p>
          <p className="font-scripture text-[20px] leading-snug">{verse.exhale}</p>
          <p className={`${TYPE.small} mt-1 opacity-70`}>{ref}. {gentle ? 'You don’t have to do anything else right now.' : 'Breathe in the first line, out the second, and let it settle.'}</p>
        </div>
        <button type="button" onClick={() => navigate('/meditate', { state: { catalogId: verse.id } })} className={`flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-[22px] px-[26px] font-medium transition-opacity hover:opacity-90 ${TYPE.body}`} style={{ background: r.cta, color: r.ctaText }}>
          Breathe with me ↗
        </button>
      </div>
    </section>
  );
}
