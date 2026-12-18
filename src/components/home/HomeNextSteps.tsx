import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, ChevronRight, NotebookPen, Repeat, Sparkles } from 'lucide-react';
import type { Curriculum } from '@/types/curriculum';
import type { Discovery } from '@/lib/home/discoveries';
import { nextRequest } from '@/lib/discovery/generate';
import { dateKey } from '@/lib/activityLog';
import { getGeneralJournalEntry, saveGeneralJournalEntry } from '@/lib/journalStorage';
import { TYPE, type HomeTheme } from './homeTheme';

const short = (book: string) => (book === 'Psalms' ? 'Psalm' : book);

/**
 * After a reader's first discovery, Home moves them on: "Your journey continues here",
 * with the natural next steps, and (on that first day) a way back into the discovery.
 */
export function HomeNextSteps({ theme, discovery, curriculum, showRevisit }: { theme: HomeTheme; discovery: Discovery; curriculum: Curriculum; showRevisit: boolean }) {
  const navigate = useNavigate();
  const t = theme.today;
  const wt = discovery.walkthrough;
  const next = nextRequest(discovery);
  const firstLesson = curriculum.phases[0]?.modules[0]?.sections[0]?.lessons[0];

  const openDiscovery = () =>
    navigate('/bible', {
      state: { initialReference: { book: wt.book, chapter: wt.chapter, verse: wt.verses.find(v => !v.context)?.n ?? wt.verses[0].n }, walkthrough: discovery.id },
    });

  const openJournal = () => {
    // Today's page, the same one the journal card on Home writes to
    const id = `home-${dateKey(new Date())}`;
    if (!getGeneralJournalEntry(id)) {
      const now = new Date();
      saveGeneralJournalEntry({ id, title: now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), text: '', createdAt: now.toISOString(), updatedAt: now.toISOString() });
    }
    navigate('/journal', { state: { entryId: id } });
  };

  const showRhythm = () => {
    const el = document.querySelector<HTMLElement>('[data-tour="rhythm-card"]');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.animate([{ boxShadow: '0 0 0 0 rgba(255,255,255,0)' }, { boxShadow: '0 0 0 3px rgba(255,255,255,0.4)' }, { boxShadow: '0 0 0 0 rgba(255,255,255,0)' }], { duration: 1400 });
  };

  const steps = [
    next &&
      'start' in next && {
        icon: Sparkles,
        tag: `Continue in ${short(wt.book)} ${wt.chapter}`,
        title: `${short(next.book)} ${next.chapter}:${next.start}–${next.end}`,
        detail: 'Keep reading where your discovery stopped. Sophia draws out the verses that come next.',
        go: () => navigate('/bible', { state: { initialReference: { book: next.book, chapter: next.chapter, verse: next.start }, discover: next } }),
      },
    {
      icon: BookOpen,
      tag: 'Your learning path',
      title: firstLesson ? firstLesson.title : curriculum.title,
      detail: `Lesson 1 of ${curriculum.title}${firstLesson?.estimatedMinutes ? ` · about ${firstLesson.estimatedMinutes} minutes` : ''}`,
      go: () => navigate('/learn'),
    },
    { icon: Repeat, tag: 'Your practices', title: 'Today’s practices', detail: 'A few simple ways to spend time with God today.', go: showRhythm },
    { icon: NotebookPen, tag: 'Journal', title: 'A page for today', detail: 'Write down what you noticed about God, or a prayer.', go: openJournal },
  ].filter(Boolean) as { icon: typeof Sparkles; tag: string; title: string; detail: string; go: () => void }[];

  return (
    <>
      <section className="flex w-full flex-col items-center px-[50px] text-center max-lg:px-0">
        <p className={TYPE.label} style={{ color: t.text }}>
          FIRST DISCOVERY COMPLETE
        </p>
        <span className="h-3" />
        <h2 className={TYPE.display} style={{ color: t.text }}>
          Your journey continues here
        </h2>
        <span className="h-3" />
        <p className={`max-w-[520px] ${TYPE.bodyL}`} style={{ color: t.text }}>
          You’ve finished your first discovery in {wt.label}. Here’s what’s waiting for you.
        </p>
      </section>

      <div className="flex w-full flex-col" style={{ gap: theme.cardsGap }}>
        <section className="flex w-full flex-col overflow-hidden rounded-[28px] border px-[30px] py-5 max-sm:px-5" style={{ background: theme.constellation.bg, borderColor: theme.card.border }}>
          <ul className="flex flex-col">
            {steps.map(({ icon: Icon, tag, title, detail, go }, i) => (
              <li key={tag} className={i ? 'border-t' : ''} style={{ borderColor: theme.card.divider }}>
                <button type="button" onClick={go} className="group flex w-full items-center gap-4 py-4 text-left">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full" style={{ background: theme.path.badge, color: theme.path.icon }}>
                    <Icon className="size-5" strokeWidth={1.75} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className={TYPE.label} style={{ color: theme.portraits.desc, opacity: 0.85 }}>
                      {tag}
                    </span>
                    <span className={`font-medium ${TYPE.bodyL}`} style={{ color: theme.card.title }}>
                      {title}
                    </span>
                    <span className={TYPE.small} style={{ color: theme.portraits.desc }}>
                      {detail}
                    </span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-white/50 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* The first day only: back into the discovery, exactly as it was */}
        {showRevisit && (
          <button
            type="button"
            onClick={openDiscovery}
            className="group flex w-full flex-col gap-2 overflow-hidden rounded-[28px] border px-[30px] py-6 text-left transition-[filter] hover:brightness-110 max-sm:px-5"
            style={{ background: theme.constellation.bg, borderColor: theme.card.border }}
          >
            <span className={TYPE.label} style={{ color: theme.portraits.desc, opacity: 0.85 }}>
              REVISIT YOUR DISCOVERY · {wt.label.toUpperCase()}
            </span>
            <span className={TYPE.heading} style={{ color: theme.card.title }}>
              {wt.heading}
            </span>
            <span className={`flex items-center gap-1.5 font-medium ${TYPE.body}`} style={{ color: theme.constellation.link }}>
              Open it in the Bible <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        )}
      </div>
    </>
  );
}
