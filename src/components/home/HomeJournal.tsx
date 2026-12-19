import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dateKey } from '@/lib/activityLog';
import { deleteGeneralJournalEntry, getGeneralJournalEntries, getGeneralJournalEntry, saveGeneralJournalEntry, SAVE_FAILED_MESSAGE, type GeneralJournalEntry } from '@/lib/journalStorage';
import { HandHeart, RefreshCw } from 'lucide-react';
import { nextPrompt, notePromptPlace, todaysPrompt } from '@/lib/journal/prompts';
import { previewText, splitPrayers, type PrayerText } from '@/components/journal/editor/refs';
import { getIntention } from '@/lib/today/practices';
import { Expand } from './homeIcons';
import { TYPE, type HomeTheme } from './homeTheme';
import { CrisisCard } from '@/components/safety/CrisisCard';

/** Height of each ruled line on the page */
const LINE = 30;

const todayId = (d = new Date()) => `home-${dateKey(d)}`;
const longDate = (d = new Date()) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

/**
 * A page with more than plain words in it (a prayer, a verse, formatting from the full journal).
 * The plain box here would show its markup, so Home shows it read as words instead.
 */
const isRich = (e?: GeneralJournalEntry) =>
  !!e && (/^:::(prayer|verse)\b/m.test(e.text) || (e.format === 'md' && /(\*\*|==|~~|<u>|^#{1,6}\s|^\s*([-*+]|\d+\.)\s|^>|^\||\\[-#>*+.])/m.test(e.text)));

/** Prayers still being prayed, each with a small prayer icon */
function PrayerList({ prayers, color, small }: { prayers: PrayerText[]; color: string; small?: boolean }) {
  if (!prayers.length) return null;
  // Spans, as it sits inside a button
  return (
    <span role="list" aria-label="Prayers" className="mt-1 flex flex-col gap-1">
      {prayers.map((p, i) => (
        <span role="listitem" key={i} className={`flex items-start gap-2 ${small ? TYPE.small : TYPE.body}`} style={{ color }}>
          <HandHeart className="mt-[3px] size-3.5 shrink-0 opacity-80" aria-hidden />
          <span className="line-clamp-1 min-w-0">{p.text}</span>
        </span>
      ))}
    </span>
  );
}

/** Journal: today's page, written right on Home, that opens into the full journal */
export function HomeJournal({ theme, readingPlace }: { theme: HomeTheme; /** Today's reading, for a prompt about it */ readingPlace?: string }) {
  const navigate = useNavigate();
  const id = todayId();
  const [text, setText] = useState(() => getGeneralJournalEntry(id)?.text ?? '');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  // Today's page holds a prayer, a verse or formatting from the full journal: shown read, not as markup
  const [rich] = useState(() => isRich(getGeneralJournalEntry(id)));
  // Today's prompt (the same all day, and the same in the Journal); "Another prompt" steps through others
  const [, setPromptTick] = useState(0);
  useEffect(() => notePromptPlace(readingPlace), [readingPlace]);
  const prompt = todaysPrompt(getIntention()?.text, new Date(), readingPlace);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const firstRender = useRef(true);

  const now = new Date();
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
        const ok = existing ? deleteGeneralJournalEntry(id) : true;
        setStatus(ok ? 'idle' : 'failed');
        return;
      }
      const stamp = new Date().toISOString();
      const ok = saveGeneralJournalEntry({ ...existing, id, title: existing?.title || longDate(), text, createdAt: existing?.createdAt ?? stamp, updatedAt: stamp });
      setStatus(ok ? 'saved' : 'failed');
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
    <section data-tour-id="home-journal" className="flex w-full flex-col gap-5 overflow-hidden rounded-[28px] border px-[30px] pb-7 pt-7 max-sm:px-5" style={{ background: theme.constellation.bg, borderColor: theme.card.border }}>
      <div className="flex w-full flex-col gap-[15px]">
        <div className="flex w-full items-center justify-between gap-3">
          <h3 className={`min-w-0 flex-1 ${TYPE.heading}`} style={{ color: theme.card.title }}>
            Journal
          </h3>
          <button type="button" onClick={() => navigate('/journal')} className={`shrink-0 whitespace-nowrap rounded-full border border-white/25 px-4 py-1.5 text-white transition-colors hover:bg-white/10 ${TYPE.small}`}>
            All entries
          </button>
          <button type="button" onClick={() => open(id)} aria-label="Open today’s page in your full journal" className="shrink-0 rounded-full p-1.5 transition-colors hover:bg-white/10">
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
            {status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved' : status === 'failed' ? SAVE_FAILED_MESSAGE : ''}
          </span>
        </div>
        {/* Today's prompt */}
        <div className="mt-3 flex items-start gap-3 rounded-2xl px-4 py-3" style={{ background: 'rgba(255,255,255,0.05)' }}>
          <div className="min-w-0 flex-1">
            <p className={`font-semibold uppercase tracking-[0.14em] ${TYPE.small}`} style={{ color: soft, fontSize: 11 }}>
              Today’s prompt
            </p>
            <p className={`mt-1 font-playfair italic ${TYPE.bodyL}`} style={{ color: theme.card.title }}>
              {prompt}
            </p>
            <button
              type="button"
              onClick={() => {
                if (rich) {
                  // A page with prayers or verses is written in the full journal: the prompt goes at its end
                  const existing = getGeneralJournalEntry(id);
                  if (existing && !existing.text.includes(prompt)) saveGeneralJournalEntry({ ...existing, text: `${existing.text.trimEnd()}\n\n${prompt}\n`, updatedAt: new Date().toISOString() });
                  open(id);
                  return;
                }
                // Starts the page with the prompt, ready to answer beneath it
                if (!text.includes(prompt)) setText(t => (t.trim() ? `${t.trimEnd()}\n\n${prompt}\n` : `${prompt}\n`));
                requestAnimationFrame(() => {
                  const el = textRef.current;
                  if (el) {
                    el.focus();
                    el.setSelectionRange(el.value.length, el.value.length);
                  }
                });
              }}
              className={`mt-2 font-medium hover:underline ${TYPE.small}`}
              style={{ color: theme.constellation.link }}
            >
              Write about this →
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              nextPrompt();
              setPromptTick(t => t + 1);
            }}
            aria-label="Another prompt"
            title="Another prompt"
            className="shrink-0 rounded-full p-1.5 transition-colors hover:bg-white/10"
            style={{ color: soft }}
          >
            <RefreshCw className="size-4" />
          </button>
        </div>
        {rich ? (
          <button type="button" onClick={() => open(id)} className="mt-3 flex flex-col gap-1 rounded-xl text-left transition-opacity hover:opacity-85">
            {(() => {
              const words = previewText(text);
              const prayers = splitPrayers(text).prayers.filter(p => !p.answered);
              return (
                <>
                  {words && (
                    <span className={`line-clamp-4 ${TYPE.bodyL}`} style={{ color: theme.card.title }}>
                      {words}
                    </span>
                  )}
                  <PrayerList prayers={prayers.slice(0, 4)} color={theme.card.title} />
                  <span className={`mt-2 font-medium ${TYPE.small}`} style={{ color: theme.constellation.link }}>
                    Keep writing in your journal →
                  </span>
                </>
              );
            })()}
          </button>
        ) : (
          <>
            <label htmlFor="home-journal" className="sr-only">
              Today’s journal entry
            </label>
            <textarea
              ref={textRef}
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
            <CrisisCard text={text} dark />
          </>
        )}
      </div>

      {/* Earlier pages */}
      {recent.length > 0 && (
        <ul className="flex flex-col">
          {recent.map(e => {
            const words = previewText(e.text);
            const prayers = splitPrayers(e.text).prayers.filter(p => !p.answered).slice(0, 3);
            return (
            <li key={e.id}>
              <button type="button" onClick={() => open(e.id)} className="flex w-full flex-col gap-0.5 border-t py-3 text-left transition-opacity hover:opacity-80" style={{ borderColor: theme.card.divider }}>
                <span className={`font-medium ${TYPE.body}`} style={{ color: theme.card.title }}>
                  {e.title.trim() || new Date(e.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
                </span>
                {(words || !prayers.length) && (
                  <span className={`line-clamp-1 ${TYPE.small}`} style={{ color: soft }}>
                    {words || 'No words yet'}
                  </span>
                )}
                <PrayerList prayers={prayers} color={soft} small />
              </button>
            </li>
            );
          })}
        </ul>
      )}

    </section>
  );
}
