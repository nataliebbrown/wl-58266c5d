import { eraseEverything } from '@/lib/eraseEverything';
import { CheckInMonth } from '@/components/checkin/CheckInMonth';
import { noticingOn, setNoticing } from '@/lib/checkin/overTime';
import { appAwareOn, setAppAware } from '@/lib/sophia/appContext';
import { ALL_AREAS, AREAS, type AreaId } from '@/lib/wholeness/areas';
import { DAY_NAMES, getWholenessProfile, setWholenessProfile, type WholenessProfile } from '@/lib/wholeness/weekly';
import { useInstall } from '@/lib/app/install';
import { adaptOn, getLayout, resetLayout, setAdapt } from '@/lib/home/layout';
import { readingConsent, setReadingConsent } from '@/lib/constellation/notice';
import { useRef, useState } from 'react';
import { backupDate, backupFileName, buildBackup, parseBackup, restoreBackup, type Backup } from '@/lib/backup';
import { detectPlatform, installGuide, installedNote } from '@/lib/app/platform';
import { readingStats } from '@/lib/readingStats';
import { useNavigate } from 'react-router-dom';
import { User, Moon, Sun, RotateCcw, ChevronRight, BookOpen, Heart, GraduationCap, Users, Compass, FileText, Shield, Info, Download, Upload } from 'lucide-react';
import { getQuizData, setQuizData } from '@/lib/onboardingState';
import { getInsightCount } from '@/lib/insights';
import { useTheme, type Theme } from '@/lib/theme';
import { getPrayerPause, REMINDER_OPTIONS, setPrayerReminder, type PrayerReminder } from '@/lib/prayerPause';

// ============ Label maps ============

const BACKGROUND_LABELS: Record<string, string> = {
  new_to_faith: 'New to Faith',
  believer_going_deeper: 'Believer Going Deeper',
  pastor_leader: 'Pastor / Leader',
  seminary_student: 'Seminary Student',
  exploring_faith: 'Exploring Faith',
};

const LEARNING_LABELS: Record<string, string> = {
  reading_reflection: 'Reading & Reflection',
  visual_learner: 'Visual Learner',
  conversation_discussion: 'Conversation & Discussion',
  hands_on_interactive: 'Hands-On & Interactive',
  connections_patterns: 'Connections & Patterns',
};

const COMMUNITY_LABELS: Record<string, string> = {
  individual_study: 'Individual Study',
  small_group: 'Small Group',
  group_leader: 'Group Leader',
  seeking_community: 'Seeking Community',
  both_personal_group: 'Both Personal & Group',
};

const SEASON_LABELS: Record<string, string> = {
  deeper_relationship: 'Seeking a Deeper Relationship with God',
  questions_doubts: 'Working Through Questions & Doubts',
  difficult_situation: 'Walking Through a Difficult Season',
  ministry_preparation: 'Preparing for Ministry',
  understand_bible: 'Wanting to Understand the Bible',
  spiritual_growth: 'Focused on Spiritual Growth',
};

// ============ Sub-components ============

function SectionHeader({ label }: { label: string }) {
  return (
    <p className="text-[10px] font-medium uppercase tracking-[0.3em] text-foreground/35 dark:text-wl-olive-300/50 px-1 mb-3">
      {label}
    </p>
  );
}

/** Their focus area and weekly check-in day (src/lib/wholeness/weekly.ts) */
function WholenessRows() {
  const [profile, setProfile] = useState(() => getWholenessProfile());
  const update = (patch: Partial<WholenessProfile>) => {
    setWholenessProfile({ ...patch, asked: true });
    setProfile(getWholenessProfile());
  };
  return (
    <>
      <AnswerRow
        icon={Heart}
        label="Where you’d most like God’s help"
        value={profile.focus ?? null}
        options={Object.fromEntries(ALL_AREAS.map(a => [a, AREAS[a].choice]))}
        onChange={v => update({ focus: v as AreaId })}
      />
      <AnswerRow
        icon={Compass}
        label="Weekly check-in day"
        value={profile.day === undefined ? null : String(profile.day)}
        options={Object.fromEntries(DAY_NAMES.map((d, i) => [String(i), d]))}
        onChange={v => update({ day: Number(v) })}
      />
      <TextRow label="Your church" placeholder="Optional" value={profile.church ?? ''} onChange={v => update({ church: v || undefined })} />
      <TextRow label="Your small group" placeholder="Optional" value={profile.smallGroup ?? ''} onChange={v => update({ smallGroup: v || undefined })} />
    </>
  );
}

/** A short text answer (their church) */
function TextRow({ label, value, placeholder, onChange }: { label: string; value: string; placeholder?: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-3 border-t border-foreground/[0.06] px-4 py-3 dark:border-wl-olive-300/10">
      <Users className="h-4 w-4 shrink-0 text-foreground/40" />
      <span className="min-w-0 flex-1 text-sm text-foreground/80">{label}</span>
      <input value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} className="w-[55%] rounded-lg border border-foreground/12 bg-transparent px-3 py-1.5 text-[13px] text-foreground/75 outline-none placeholder:text-foreground/35" />
    </label>
  );
}

/** One onboarding answer, changeable */
function AnswerRow({ icon: Icon, label, value, options, onChange }: { icon: typeof User; label: string; value: string | null; options: Record<string, string>; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-3 border-t border-foreground/[0.06] px-4 py-3 dark:border-wl-olive-300/10">
      <Icon className="h-4 w-4 shrink-0 text-foreground/40" />
      <span className="min-w-0 flex-1 text-sm text-foreground/80">{label}</span>
      <select value={value ?? ''} onChange={e => onChange(e.target.value)} className="max-w-[60%] truncate rounded-lg border border-foreground/12 bg-transparent px-2 py-1.5 text-[13px] text-foreground/75">
        {!value && <option value="">Choose…</option>}
        {Object.entries(options).map(([k, l]) => (
          <option key={k} value={k}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

/** What Sophia and Home call them: tap to change it, leave it empty for no name */
function NameRow({ name, onSave }: { name: string | null; onSave: (name: string | null) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name ?? '');
  const save = () => {
    onSave(draft.trim() || null);
    setEditing(false);
  };
  if (!editing)
    return (
      <SettingsRow
        icon={User}
        label={name || 'No name set'}
        value={name ? 'Your name. Tap to change it.' : 'Tap to add the name you’d like to be called'}
        onClick={() => {
          setDraft(name ?? '');
          setEditing(true);
        }}
      />
    );
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        save();
      }}
      className="flex items-center gap-3 px-4 py-3"
    >
      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-wl-olive/10 dark:bg-wl-olive-300/10">
        <User className="h-4 w-4 text-wl-olive/60 dark:text-wl-olive-300/60" />
      </div>
      <input
        autoFocus
        value={draft}
        maxLength={40}
        onChange={e => setDraft(e.target.value)}
        onKeyDown={e => e.key === 'Escape' && setEditing(false)}
        placeholder="What should we call you?"
        aria-label="Your name"
        className="min-w-0 flex-1 rounded-lg border border-foreground/12 bg-transparent px-3 py-1.5 text-sm text-foreground/80 outline-none placeholder:text-foreground/35"
      />
      <button type="submit" className="rounded-lg bg-foreground/85 px-3 py-1.5 text-[13px] font-medium text-background hover:bg-foreground">
        Save
      </button>
      <button type="button" onClick={() => setEditing(false)} className="px-1 text-[13px] text-foreground/50 hover:text-foreground/75">
        Cancel
      </button>
    </form>
  );
}

function SettingsRow({
  icon: Icon,
  label,
  value,
  onClick,
  destructive,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value?: string | null;
  onClick?: () => void;
  destructive?: boolean;
}) {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      {...(onClick ? { onClick } : {})}
      className={`flex items-center gap-3.5 w-full text-left px-4 py-3.5 rounded-xl transition-colors ${
        onClick ? 'hover:bg-foreground/[0.03] active:bg-foreground/[0.06]' : ''
      }`}
    >
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
          destructive
            ? 'bg-red-500/10 dark:bg-red-400/10'
            : 'bg-wl-olive/10 dark:bg-wl-olive-300/10'
        }`}
      >
        <Icon
          className={`w-4 h-4 ${
            destructive
              ? 'text-red-500/70 dark:text-red-400/70'
              : 'text-wl-olive/60 dark:text-wl-olive-300/60'
          }`}
        />
      </div>
      <div className="flex-1 min-w-0">
        <p
          className={`text-sm font-medium ${
            destructive
              ? 'text-red-600/80 dark:text-red-400/80'
              : 'text-foreground/80'
          }`}
        >
          {label}
        </p>
        {value && (
          <p className="text-[12px] text-foreground/40 dark:text-wl-olive-300/50 truncate mt-0.5">
            {value}
          </p>
        )}
      </div>
      {onClick && (
        <ChevronRight className="w-4 h-4 text-foreground/20 flex-shrink-0" />
      )}
    </Wrapper>
  );
}

// ============ Main ============

export default function Settings() {
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(getQuizData);
  const answer = (change: Partial<ReturnType<typeof getQuizData>>) => {
    const next = { ...quiz, ...change };
    setQuizData(next);
    setQuiz(next);
  };
  const reading = readingStats();
  const insightCount = getInsightCount();
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Everything on this device: journal, practices, check-ins, highlights, notes, progress
  const handleReset = () => eraseEverything();

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-auto">
        <div className="max-w-xl mx-auto px-6 py-10">
          <h2 className="text-2xl font-semibold text-foreground mb-8">Settings</h2>

          {/* Profile */}
          <SectionHeader label="Profile" />
          <div className="rounded-2xl border border-foreground/[0.06] dark:border-wl-olive-300/10 mb-8 overflow-hidden">
            <NameRow name={quiz.name} onSave={name => answer({ name })} />
            {/* Your answers: change one and the app adapts (src/lib/experience.ts) */}
            <AnswerRow icon={User} label="Background" value={quiz.spiritualBackground} options={BACKGROUND_LABELS} onChange={v => answer({ spiritualBackground: v })} />
            <AnswerRow icon={GraduationCap} label="How you learn" value={quiz.learningStyle} options={LEARNING_LABELS} onChange={v => answer({ learningStyle: v })} />
            <AnswerRow icon={Users} label="Community" value={quiz.communityPreference} options={COMMUNITY_LABELS} onChange={v => answer({ communityPreference: v })} />
            <AnswerRow icon={Compass} label="This season" value={quiz.currentSeason} options={SEASON_LABELS} onChange={v => answer({ currentSeason: v })} />
          </div>

          <p className="-mt-6 mb-8 px-1 text-[12px] leading-relaxed text-foreground/45">
            Wholelicity adapts to these: what Home shows first, how Sophia speaks with you, the pause before Scripture, and more. Change one whenever your season changes.
          </p>

          {/* Appearance */}
          <SectionHeader label="Appearance" />
          <div className="rounded-2xl border border-foreground/[0.06] dark:border-wl-olive-300/10 mb-8 overflow-hidden">
            <ThemeRow />
          </div>

          {/* How Home is arranged: edit it, or go back to the suggested order */}
          <SectionHeader label="Home layout" />
          <div className="rounded-2xl border border-foreground/[0.06] dark:border-wl-olive-300/10 mb-8 overflow-hidden">
            <HomeLayoutRow />
          </div>

          {/* The app on their phone or computer: its own window, or full screen from the Home Screen */}
          <SectionHeader label="Get the app" />
          <div className="rounded-2xl border border-foreground/[0.06] dark:border-wl-olive-300/10 mb-8 overflow-hidden">
            <InstallRow />
          </div>

          {/* The daily check-in: their month, and whether Sophia may notice patterns */}
          <SectionHeader label="Daily check-in" />
          <div className="rounded-2xl border border-foreground/[0.06] dark:border-wl-olive-300/10 mb-8 overflow-hidden">
            <CheckInRow />
          </div>

          {/* Living whole: the area they'd most like God's help with, and their weekly check-in day */}
          <SectionHeader label="Living whole" />
          <div className="rounded-2xl border border-foreground/[0.06] dark:border-wl-olive-300/10 mb-8 overflow-hidden [&>label:first-child]:border-t-0">
            <WholenessRows />
          </div>

          {/* Prayer */}
          <SectionHeader label="Before Scripture" />
          <div className="rounded-2xl border border-foreground/[0.06] dark:border-wl-olive-300/10 mb-8 overflow-hidden">
            <PrayerPauseRow />
          </div>

          {/* What Sophia may know of their time in the app */}
          <SectionHeader label="Sophia" />
          <div className="rounded-2xl border border-foreground/[0.06] dark:border-wl-olive-300/10 mb-8 overflow-hidden">
            <AppAwareRow />
          </div>

          {/* Your constellation */}
          <SectionHeader label="Your constellation" />
          <div className="rounded-2xl border border-foreground/[0.06] dark:border-wl-olive-300/10 mb-8 overflow-hidden">
            <NoticingRow />
          </div>

          {/* Activity */}
          <SectionHeader label="Activity" />
          <div className="rounded-2xl border border-foreground/[0.06] dark:border-wl-olive-300/10 mb-8 overflow-hidden">
            <SettingsRow
              icon={BookOpen}
              label="Chapters read"
              value={
                reading.chapters
                  ? `${reading.chapters} chapter${reading.chapters !== 1 ? 's' : ''} of Scripture${reading.days ? `, over ${reading.days} day${reading.days !== 1 ? 's' : ''}` : ''}`
                  : 'None yet. A chapter counts after a minute or so in the Bible.'
              }
            />
            {/* Saved insights live in the constellation */}
            <SettingsRow
              icon={Heart}
              label="Saved insights"
              value={`${insightCount} insight${insightCount !== 1 ? 's' : ''}, kept in your constellation`}
              onClick={() => navigate('/constellation', { state: { tab: 'insights' } })}
            />
          </div>

          {/* Data */}
          <SectionHeader label="Data" />
          <div className="rounded-2xl border border-foreground/[0.06] dark:border-wl-olive-300/10 mb-8 overflow-hidden">
            <BackupRows />
            {!showResetConfirm ? (
              <SettingsRow
                icon={RotateCcw}
                label="Erase everything on this device"
                value="Your journal, practices, check-ins, notes and progress"
                onClick={() => setShowResetConfirm(true)}
                destructive
              />
            ) : (
              <div className="px-4 py-4">
                <p className="text-sm text-foreground/70 mb-3">
                  This erases everything saved in this browser: your journal, practices, check-ins, highlights, notes, conversations with Sophia and progress. Then you’ll start from the beginning. It can’t be undone.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleReset}
                    className="flex-1 py-2 rounded-xl text-sm font-medium bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-colors"
                  >
                    Erase everything
                  </button>
                  <button
                    onClick={() => setShowResetConfirm(false)}
                    className="flex-1 py-2 rounded-xl text-sm font-medium border border-foreground/10 text-foreground/60 hover:bg-foreground/[0.03] transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* About */}
          <SectionHeader label="About" />
          <div className="rounded-2xl border border-foreground/[0.06] dark:border-wl-olive-300/10 mb-8 overflow-hidden">
            <div className="px-4 py-3.5">
              <p className="text-sm text-foreground/60">wholelicity</p>
              <p className="text-[12px] text-foreground/30 mt-0.5">
                Know God. Know yourself. Live whole.
              </p>
            </div>
            <SettingsRow
              icon={Info}
              label="About wholelicity"
              onClick={() => navigate('/about')}
            />
            <SettingsRow
              icon={FileText}
              label="Terms of Service"
              onClick={() => navigate('/terms')}
            />
            <SettingsRow
              icon={Shield}
              label="Privacy Policy"
              onClick={() => navigate('/privacy')}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Whether Sophia may see what they're doing in the app (asked once in its chats; off until they say yes) */
function AppAwareRow() {
  const [on, setOn] = useState(() => appAwareOn());
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">Let Sophia see what you’re doing</p>
        <p className="text-xs text-muted-foreground">Today’s reading, what you’ve read, your lesson and studies, your intention, your practices, your check-ins (and the note you add), your church and small group and the verses you’re memorizing, so it can help without asking. Your journal is only shared if you let it notice what you write. Off until you say yes.</p>
      </div>
      <div role="radiogroup" aria-label="Let Sophia see what you’re doing" className="inline-flex shrink-0 rounded-full border border-foreground/10 p-0.5">
        {([true, false] as const).map(v => (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={on === v}
            onClick={() => {
              setOn(v);
              setAppAware(v);
            }}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${on === v ? 'bg-foreground text-background' : 'text-foreground/60 hover:text-foreground'}`}
          >
            {v ? 'On' : 'Off'}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Whether Sophia may read what they write, so their constellation reflects it */
function NoticingRow() {
  const [on, setOn] = useState(() => readingConsent() === 'on');
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">Let Sophia notice what you write</p>
        <p className="text-xs text-muted-foreground">Sophia reads your journal, reflections and chats for the ways of God they reach toward, so your sky reflects them.</p>
      </div>
      <div role="radiogroup" aria-label="Let Sophia notice what you write" className="inline-flex shrink-0 rounded-full border border-foreground/10 p-0.5">
        {([true, false] as const).map(v => (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={on === v}
            onClick={() => {
              setOn(v);
              setReadingConsent(v ? 'on' : 'off');
            }}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${on === v ? 'bg-foreground text-background' : 'text-foreground/60 hover:text-foreground'}`}
          >
            {v ? 'On' : 'Off'}
          </button>
        ))}
      </div>
    </div>
  );
}

/** How often to pause and pray before opening the Word */
function PrayerPauseRow() {
  const [reminder, setReminder] = useState<PrayerReminder>(() => getPrayerPause().reminder);
  return (
    <div className="px-4 py-3.5">
      <p className="text-sm font-medium text-foreground">A pause to pray</p>
      <p className="text-xs text-muted-foreground">A quiet moment to be still and ask God to speak before you read. You can always start one from the prayer button above the Bible.</p>
      <div role="radiogroup" aria-label="When to pause to pray" className="mt-3 flex flex-col gap-1">
        {REMINDER_OPTIONS.map(o => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={reminder === o.id}
            onClick={() => {
              setReminder(o.id);
              setPrayerReminder(o.id);
            }}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${reminder === o.id ? 'bg-foreground/[0.06] text-foreground' : 'text-foreground/60 hover:bg-foreground/[0.03]'}`}
          >
            <span className={`size-3.5 shrink-0 rounded-full border ${reminder === o.id ? 'border-[5px] border-foreground' : 'border-foreground/30'}`} />
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ThemeRow() {
  const [theme, setTheme] = useTheme();
  const options: { id: Theme; label: string; icon: typeof Sun }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
  ];
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">Theme</p>
        <p className="text-xs text-muted-foreground">Every page except Home, which keeps its own look</p>
      </div>
      <div role="radiogroup" aria-label="Theme" className="inline-flex shrink-0 rounded-full border border-foreground/10 p-0.5">
        {options.map(({ id, label, icon: Icon }) => {
          const on = theme === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setTheme(id)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                on ? 'bg-foreground text-background' : 'text-foreground/60 hover:text-foreground'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Install Wholelicity: the browser's own dialog where it has one, or the steps for this device and browser */
function InstallRow() {
  const { installed, canPrompt, install } = useInstall();
  const platform = detectPlatform();
  const guide = installGuide(platform);
  return (
    <div className="flex items-start gap-3.5 px-4 py-3.5" data-testid="install-row">
      <img src="/icons/icon-192.png" alt="" className="size-10 shrink-0 rounded-[10px]" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{installed ? 'You’re in the Wholelicity app' : guide.title}</p>
        {installed ? (
          <p className="text-xs text-muted-foreground">{installedNote(platform.device)}</p>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">{guide.blurb}</p>
            {canPrompt && (
              <button type="button" onClick={() => install()} className="mt-3 rounded-full bg-foreground px-4 py-1.5 text-[13px] font-medium text-background transition-opacity hover:opacity-90">
                Install Wholelicity
              </button>
            )}
            {!canPrompt && guide.steps.length > 0 && (
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
                {guide.steps.map(step => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            )}
            {!canPrompt && guide.instead && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{guide.instead}</p>}
          </>
        )}
      </div>
    </div>
  );
}

/** Download everything on this device as one file, or put a backup back */
function BackupRows() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [pending, setPending] = useState<Backup | null>(null);

  const download = () => {
    try {
      const backup = buildBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = backupFileName();
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage({ kind: 'ok', text: 'Your backup is downloading. Keep it somewhere safe, like your files or cloud storage.' });
    } catch {
      setMessage({ kind: 'error', text: 'The backup couldn’t be made just now. Please try again.' });
    }
  };

  const pick = async (file: File | undefined) => {
    setPending(null);
    if (!file) return;
    try {
      const parsed = parseBackup(await file.text());
      if ('backup' in parsed) {
        setPending(parsed.backup);
        setMessage(null);
      } else setMessage({ kind: 'error', text: parsed.message });
    } catch {
      setMessage({ kind: 'error', text: 'This file couldn’t be read. Please choose a Wholelicity backup file (it ends in .json).' });
    }
  };

  const restore = () => {
    if (!pending) return;
    if (restoreBackup(pending)) {
      // A full reload, so everything the app holds in memory comes from the backup
      window.location.reload();
    } else {
      setPending(null);
      setMessage({ kind: 'error', text: 'The backup couldn’t be restored, because this browser’s storage is full. Nothing on this device was changed.' });
    }
  };

  return (
    <>
      <SettingsRow icon={Download} label="Download a backup" value="Your journal, highlights, notes, check-ins and progress, in one file" onClick={download} />
      <SettingsRow icon={Upload} label="Restore from a backup" value="Put back everything from a backup file" onClick={() => fileInput.current?.click()} />
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="Choose a backup file"
        data-testid="restore-file"
        onChange={e => {
          void pick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {pending && (
        <div className="px-4 py-4" role="alertdialog" aria-label="Restore from a backup">
          <p className="mb-3 text-sm text-foreground/70">This replaces what’s on this device with the backup from {backupDate(pending)}.</p>
          <div className="flex gap-2">
            <button type="button" onClick={restore} className="flex-1 rounded-xl bg-foreground py-2 text-sm font-medium text-background transition-opacity hover:opacity-90">
              Restore
            </button>
            <button type="button" onClick={() => setPending(null)} className="flex-1 rounded-xl border border-foreground/10 py-2 text-sm font-medium text-foreground/60 transition-colors hover:bg-foreground/[0.03]">
              Cancel
            </button>
          </div>
        </div>
      )}
      {message && (
        <p role={message.kind === 'error' ? 'alert' : 'status'} className={`px-4 pb-3 text-[12px] leading-relaxed ${message.kind === 'error' ? 'text-destructive' : 'text-foreground/55'}`}>
          {message.text}
        </p>
      )}
      <p className="px-4 pb-3 text-[12px] leading-relaxed text-foreground/45">Everything you keep in Wholelicity lives only in this browser. A backup now and then keeps it safe if you clear your browser or change devices.</p>
    </>
  );
}

/** Home's layout: open Edit Home, reset to the suggested order, and whether the order follows what they use */
function HomeLayoutRow() {
  const navigate = useNavigate();
  const [layout, setLayout] = useState(() => getLayout());
  const [adapt, setAdaptState] = useState(() => adaptOn());
  const own = layout.preset !== 'balanced' || !!layout.center || layout.hidden.length > 0;
  const now = layout.preset === 'simple' ? 'Simple' : layout.preset === 'everything' ? 'Everything' : own ? 'Your own arrangement' : 'Suggested for you';
  return (
    <div className="px-4 py-3.5">
      <p className="text-sm font-medium text-foreground">Arrange Home your way</p>
      <p className="text-xs text-muted-foreground">Move cards, hide the ones you don’t use, or start from a simpler layout. Right now: {now}.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => navigate('/dashboard?edit=1')} className="rounded-full border border-foreground/15 px-3.5 py-1.5 text-[13px] text-foreground/80 hover:bg-foreground/[0.04]">
          Edit Home
        </button>
        {own && (
          <button
            type="button"
            onClick={() => {
              resetLayout();
              setLayout(getLayout());
            }}
            className="rounded-full border border-foreground/15 px-3.5 py-1.5 text-[13px] text-foreground/80 hover:bg-foreground/[0.04]"
          >
            Reset to suggested
          </button>
        )}
      </div>
      <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[13px] text-foreground/75">
        <input
          type="checkbox"
          checked={adapt}
          onChange={e => {
            setAdapt(e.target.checked);
            setAdaptState(e.target.checked);
          }}
          className="mt-0.5 size-4 accent-current"
        />
        <span>
          Let the suggested order follow what you use
          <span className="block text-xs text-muted-foreground">Cards you open often move up a little, worked out once a day. Your own arrangement is never changed.</span>
        </span>
      </label>
    </div>
  );
}

/** The daily check-in: their month, and Sophia noticing patterns (off unless they turn it on) */
function CheckInRow() {
  const [month, setMonth] = useState(false);
  const [on, setOn] = useState(() => noticingOn());
  return (
    <div className="px-4 py-3.5">
      <p className="text-sm font-medium text-foreground">How is your heart today?</p>
      <p className="text-xs text-muted-foreground">Each day you can tell Sophia how your heart is, and how you’re feeling about God. It shapes how Sophia and the app show up for you. Your check-ins are kept on this device, and Sophia only sees them if you let her see what you’re doing.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setMonth(true)} className="rounded-full border border-foreground/15 px-3.5 py-1.5 text-[13px] text-foreground/80 hover:bg-foreground/[0.04]">
          Your month
        </button>
        <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-foreground/75">
          <input
            type="checkbox"
            checked={on}
            onChange={e => {
              setNoticing(e.target.checked);
              setOn(e.target.checked);
            }}
            className="size-4 accent-current"
          />
          Let Sophia notice patterns
        </label>
      </div>
      {month && <CheckInMonth onClose={() => setMonth(false)} />}
    </div>
  );
}
