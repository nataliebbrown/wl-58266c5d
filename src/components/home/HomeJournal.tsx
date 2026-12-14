import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dateKey } from '@/lib/activityLog';
import { deleteGeneralJournalEntry, getGeneralJournalEntries, getGeneralJournalEntry, saveGeneralJournalEntry, type GeneralJournalEntry } from '@/lib/journalStorage';
import { Expand } from './homeIcons';
import { TYPE, type HomeTheme } from './homeTheme';

/** One gentle prompt a day, always turned toward God */
const PROMPTS = [
  'What did you notice about God today?',
  'Where have you seen His kindness this week?',
  'What are you bringing to Him right now?',
  'What is He teaching you in this season?',
  'Write a prayer, in your own words.',
  'What in Scripture stayed with you today?',
  'What are you thanking Him for?',
];

/** Height of each ruled line on the page */
const LINE = 30;

const todayId = (d = new Date()) => `home-${dateKey(d)}`;
const longDate = (d = new Date()) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

/** Journal: today's page, written right on Home, that opens into the full journal */
export function HomeJournal({ theme }: { theme: HomeTheme }) {
  const navigate = useNavigate();
  const id = todayId();
  const [text, setText] = useState(() => getGeneralJournalEntry(id)?.text ?? '');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const firstRender = useRef(true);

  const now = new Date();
  const prompt = PROMPTS[Math.floor(now.getTime() / 86_400_000) % PROMPTS.length];
  const recent = getGeneralJournalEntries()
    .filter(e => e.id !== id && (e.text.trim() || e.title.trim()))
    .slice(0, 2);

  // Save as they write; an emptied page is removed rather than kept blank
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setStatus('saving');
    const t = window.setTimeout(() => {
      const existing = getGeneralJournalEntry(id);
      if (!text.trim()) {
        if (existing) deleteGeneralJournalEntry(id);
        setStatus('idle');
        return;
      }
      const stamp = new Date().toISOString();
      saveGeneralJournalEntry({ id, title: existing?.title || longDate(), text, createdAt: existing?.createdAt ?? stamp, updatedAt: stamp });
      setStatus('saved');
    }, 500);
    return () => window.clearTimeout(t);
  }, [text, id]);

  /** Open an entry in the full journal; today's page is created first so it opens ready to write */
  const open = (entryId: string) => {
    if (entryId === id && !getGeneralJournalEntry(id)) {
      const stamp = new Date().toISOString();
      const entry: GeneralJournalEntry = { id, title: longDate(), text, createdAt: stamp, updatedAt: stamp };
      saveGeneralJournalEntry(entry);
    }
    navigate('/journal', { state: { entryId } });
  };

  const soft = theme.portraits.desc;
  const rule = 'rgba(255,255,255,0.09)';

  return (
    <section className="flex w-full flex-col gap-5 overflow-hidden rounded-[28px] border px-[30px] pb-7 pt-7 max-sm:px-5" style={{ background: theme.constellation.bg, borderColor: theme.card.border }}>
      <div className="flex w-full flex-col gap-[15px]">
        <div className="flex w-full items-center justify-between gap-3">
          <h3 className={`min-w-0 flex-1 ${TYPE.heading}`} style={{ color: theme.card.title }}>
            Journal
          </h3>
          <button type="button" onClick={() => open(id)} aria-label="Open today’s page in your full journal" className="rounded-full p-1.5 transition-colors hover:bg-white/10">
            <Expand color={theme.constellation.link} />
          </button>
        </div>
        <span className="h-px w-full" style={{ background: theme.card.divider }} />
      </div>

      {/* Today's page */}
      <div className="flex flex-col rounded-[20px] border px-6 pb-4 pt-5" style={{ background: 'rgba(255,255,255,0.045)', borderColor: theme.card.divider }}>
        <div className="flex items-baseline justify-between gap-3">
          <p className={TYPE.heading} style={{ color: theme.card.title }}>
            {longDate(now)}
          </p>
          <span className={`shrink-0 ${TYPE.small}`} style={{ color: soft, opacity: 0.7 }} aria-live="polite">
            {status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved' : ''}
          </span>
        </div>
        <label htmlFor="home-journal" className={`mt-1 ${TYPE.body}`} style={{ color: soft }}>
          {prompt}
        </label>
        <textarea
          id="home-journal"
          value={text}
          onChange={e => setText(e.target.value)}
          rows={5}
          placeholder="Start writing…"
          className={`home-sophia-input mt-3 w-full resize-none bg-transparent text-white outline-none ${TYPE.bodyL}`}
          style={{
            lineHeight: `${LINE}px`,
            backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${LINE - 1}px, ${rule} ${LINE - 1}px, ${rule} ${LINE}px)`,
            backgroundAttachment: 'local',
            ['--ph' as string]: soft,
          }}
        />
        <button type="button" onClick={() => open(id)} className={`mt-3 self-end font-medium hover:underline ${TYPE.body}`} style={{ color: theme.constellation.link }}>
          Keep writing in your journal ↗
        </button>
      </div>

      {/* Earlier pages */}
      {recent.length > 0 && (
        <ul className="flex flex-col">
          {recent.map(e => (
            <li key={e.id}>
              <button type="button" onClick={() => open(e.id)} className="flex w-full flex-col gap-0.5 border-t py-3 text-left transition-opacity hover:opacity-80" style={{ borderColor: theme.card.divider }}>
                <span className={`font-medium ${TYPE.body}`} style={{ color: theme.card.title }}>
                  {e.title.trim() || new Date(e.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
                </span>
                <span className={`line-clamp-1 ${TYPE.small}`} style={{ color: soft }}>
                  {e.text.trim() || 'No words yet'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className={`flex flex-wrap gap-x-5 gap-y-1 ${TYPE.body}`}>
        <button type="button" onClick={() => navigate('/journal')} className="font-medium hover:underline" style={{ color: theme.constellation.link }}>
          All entries →
        </button>
        <button type="button" onClick={() => navigate('/journal', { state: { tab: 'portraits' } })} className="font-medium hover:underline" style={{ color: theme.constellation.link }}>
          Portraits of God →
        </button>
      </div>
    </section>
  );
}
