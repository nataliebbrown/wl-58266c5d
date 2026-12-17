// ============ Go deeper (Home, for long-time believers and students) ============
//
// A way further in from what they're reading: where the passage reaches across Scripture (Threads),
// and the patterns that run through the whole Bible (Pattern Explorer).

import { useNavigate } from 'react-router-dom';
import { GitBranch, Waypoints } from 'lucide-react';
import { CardHeading } from './HomeCards';
import { TYPE, type HomeTheme } from './homeTheme';

export function HomeDeeper({ theme, passage }: { theme: HomeTheme; passage?: { book: string; chapter: number } }) {
  const navigate = useNavigate();
  const c = theme.constellation;
  const label = passage ? `${passage.book === 'Psalms' ? 'Psalm' : passage.book} ${passage.chapter}` : null;
  const row = `flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-white/[0.06]`;
  return (
    <section data-testid="home-deeper" className="flex w-full flex-col gap-3 overflow-hidden rounded-[28px] border px-[30px] pb-6 pt-7 max-sm:px-5" style={{ background: c.bg, borderColor: theme.card.border }}>
      <CardHeading theme={theme} gap={16} icon={<Waypoints size={22} strokeWidth={1.55} color={c.icon} />} title="Go deeper" />
      {label && (
        <button type="button" onClick={() => navigate('/bible', { state: { initialReference: passage, studyTool: 'threads' } })} className={row}>
          <Waypoints className="mt-0.5 size-5 shrink-0" style={{ color: c.icon }} />
          <span>
            <span className={`block font-medium ${TYPE.bodyL}`} style={{ color: theme.card.title }}>Where {label} reaches</span>
            <span className={`block ${TYPE.small}`} style={{ color: theme.portraits.desc }}>The passages it echoes and the ones that echo it, drawn as threads.</span>
          </span>
        </button>
      )}
      <button type="button" onClick={() => navigate('/patterns')} className={row}>
        <GitBranch className="mt-0.5 size-5 shrink-0" style={{ color: c.icon }} />
        <span>
          <span className={`block font-medium ${TYPE.bodyL}`} style={{ color: theme.card.title }}>Patterns across the whole Bible</span>
          <span className={`block ${TYPE.small}`} style={{ color: theme.portraits.desc }}>Themes, types and promises that run from Genesis to Revelation.</span>
        </span>
      </button>
    </section>
  );
}
