// ============ Home cards for community: leading a group, and looking for one ============

import { useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { usePracticeRunner } from '@/components/rhythm/usePracticeRunner';
import { PRACTICES } from '@/lib/today/practices';
import { Church, HandHeart, NotebookPen, Presentation, Sparkles, Users } from 'lucide-react';
import { newFromTemplate } from '@/lib/journal/templates';
import { saveGeneralJournalEntry } from '@/lib/journalStorage';
import { CardHeading } from './HomeCards';
import { TYPE, type HomeTheme } from './homeTheme';

const Row = ({ theme, icon, title, detail, onClick }: { theme: HomeTheme; icon: React.ReactNode; title: string; detail: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-white/[0.06]">
    <span className="mt-0.5 shrink-0">{icon}</span>
    <span>
      <span className={`block font-medium ${TYPE.bodyL}`} style={{ color: theme.card.title }}>{title}</span>
      <span className={`block ${TYPE.small}`} style={{ color: theme.portraits.desc }}>{detail}</span>
    </span>
  </button>
);

/** For group leaders: this week's passage, prepared with Sophia (Behind the Text, its group questions and Teach this) */
export function HomeLead({ theme, passage }: { theme: HomeTheme; passage?: { book: string; chapter: number } }) {
  const navigate = useNavigate();
  const c = theme.constellation;
  const label = passage ? `${passage.book === 'Psalms' ? 'Psalm' : passage.book} ${passage.chapter}` : null;
  return (
    <section data-testid="home-lead" className="flex w-full flex-col gap-3 overflow-hidden rounded-[28px] border px-[30px] pb-6 pt-7 max-sm:px-5" style={{ background: c.bg, borderColor: theme.card.border }}>
      <CardHeading theme={theme} gap={16} icon={<Users size={22} strokeWidth={1.55} color={c.icon} />} title={label ? `Lead this week: ${label}` : 'Lead this week'} />
      {passage && (
        <Row
          theme={theme}
          icon={<Presentation className="size-5" style={{ color: c.icon }} />}
          title="Prepare with Sophia"
          detail="Behind the Text, with questions for your group at every step and Teach this for an outline."
          onClick={() => navigate('/bible', { state: { initialReference: passage, studyTool: 'teaching' } })}
        />
      )}
      <Row theme={theme} icon={<NotebookPen className="size-5" style={{ color: c.icon }} />} title="Start your notes" detail="A page laid out for the passage, the big idea, your points and application." onClick={() => navigate('/journal', { state: { entryId: newFromTemplate('sermon') } })} />
    </section>
  );
}

/** For those looking for spiritual community: a way toward it */
export function HomeCommunity({ theme }: { theme: HomeTheme }) {
  const navigate = useNavigate();
  const runner = usePracticeRunner(() => {});
  const c = theme.constellation;
  return (
    <section data-testid="home-community" className="flex w-full flex-col gap-3 overflow-hidden rounded-[28px] border px-[30px] pb-6 pt-7 max-sm:px-5" style={{ background: c.bg, borderColor: theme.card.border }}>
      <CardHeading theme={theme} gap={16} icon={<Users size={22} strokeWidth={1.55} color={c.icon} />} title="Finding your people" />
      <Row
        theme={theme}
        icon={<Sparkles className="size-5" style={{ color: c.icon }} />}
        title="How do I find a church?"
        detail="Talk it through with Sophia: what to look for, and how to take a first step."
        onClick={() => window.dispatchEvent(new CustomEvent('home:ask-sophia', { detail: 'I’m looking for a church and a community of faith. What should I look for, and how do I take a first step?' }))}
      />
      <Row
        theme={theme}
        icon={<Church className="size-5" style={{ color: c.icon }} />}
        title="Finding a church: a short guide"
        detail="What to look for, questions to ask on a visit, and a prayer."
        onClick={() => {
          const p = PRACTICES.find(x => x.id === 'finding-church');
          if (p) runner.begin(p);
        }}
      />
      <Row theme={theme} icon={<HandHeart className="size-5" style={{ color: c.icon }} />} title="Pray for someone" detail="Keep the people you carry in Journal, and pray for one each day." onClick={() => navigate('/journal', { state: { tab: 'people' } })} />
      {createPortal(runner.players, document.body)}
    </section>
  );
}
