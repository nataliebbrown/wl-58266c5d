import { useEffect, useRef, useState } from 'react';
import { Pencil, X } from 'lucide-react';
import { INTENTION_FOCUSES, getIntention, saveIntention, type Intention, type IntentionFocus } from '@/lib/today/practices';
import { TYPE, type HomeTheme } from './homeTheme';

/** "What God is inviting you into": the intention for this season */
export function HomeIntention({
  theme,
  hideWhenEmpty = false,
  startEditing = false,
}: {
  theme: HomeTheme;
  /** Beginner view: nothing until it's set or being edited */
  hideWhenEmpty?: boolean;
  /** Opened from "Set an intention": start in the editor */
  startEditing?: boolean;
}) {
  const [intention, setIntention] = useState<Intention | null>(() => getIntention());
  const [editing, setEditing] = useState(startEditing);
  useEffect(() => {
    if (startEditing) requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }, [startEditing]);
  const ref = useRef<HTMLDivElement>(null);

  // "Set an intention" on the Start here card opens the editor here
  useEffect(() => {
    const open = () => {
      setEditing(true);
      requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    };
    window.addEventListener('home:edit-intention', open);
    return () => window.removeEventListener('home:edit-intention', open);
  }, []);

  const card = 'flex w-full flex-col overflow-hidden rounded-[28px] border px-[30px] py-7 max-sm:px-5';
  const cardStyle = { background: theme.constellation.bg, borderColor: theme.card.border };
  const wrap = (node: React.ReactNode) => (
    <div ref={ref} className="w-full empty:hidden">
      {node}
    </div>
  );

  if (editing) {
    return wrap(
      <section className={card} style={cardStyle}>
        <IntentionEditor
          theme={theme}
          current={intention}
          onSave={next => {
            saveIntention(next);
            setIntention(next);
            setEditing(false);
            window.dispatchEvent(new Event('home:progress'));
          }}
          onCancel={() => setEditing(false)}
        />
      </section>
    );
  }

  if (!intention) {
    if (hideWhenEmpty) return wrap(null);
    return wrap(
      <button type="button" onClick={() => setEditing(true)} className={`${card} gap-1.5 text-left transition-colors hover:brightness-110`} style={cardStyle}>
        <span className={TYPE.heading} style={{ color: theme.card.title }}>
          What is God inviting you into?
        </span>
        <span className={TYPE.bodyL} style={{ color: theme.portraits.desc }}>
          Set an intention for this season, and let it shape your time with Him.
        </span>
      </button>
    );
  }

  return wrap(
    <section className={`${card} gap-2`} style={cardStyle}>
      <div className="flex items-center justify-between gap-3">
        <p className={TYPE.label} style={{ color: theme.today.soft }}>
          What God is inviting you into
        </p>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Edit intention"
        >
          <Pencil className="size-3.5" />
        </button>
      </div>
      <p className={TYPE.title} style={{ color: theme.card.title }}>
        {intention.text}
      </p>
    </section>
  );
}

function IntentionEditor({ theme, current, onSave, onCancel }: { theme: HomeTheme; current: Intention | null; onSave: (i: Intention | null) => void; onCancel: () => void }) {
  const [focus, setFocus] = useState<IntentionFocus>(current?.focus ?? 'knowing-god');
  const [text, setText] = useState(current?.text ?? '');
  const example = INTENTION_FOCUSES.find(f => f.id === focus)?.example ?? '';
  const soft = theme.portraits.desc;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className={TYPE.heading} style={{ color: theme.card.title }}>
          What is God inviting you into?
        </h3>
        <button type="button" onClick={onCancel} className="flex size-8 shrink-0 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white" aria-label="Cancel">
          <X className="size-4" />
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <p className={TYPE.small} style={{ color: soft }}>
          Choose a focus
        </p>
        <div className="flex flex-wrap gap-2">
          {INTENTION_FOCUSES.map(f => {
            const on = focus === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFocus(f.id)}
                aria-pressed={on}
                className={`rounded-full border px-3 py-1 text-white transition-colors ${TYPE.small}`}
                style={{ background: on ? theme.reading.pillBg : 'transparent', borderColor: theme.card.divider, opacity: on ? 1 : 0.8 }}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="home-intention" className={TYPE.small} style={{ color: soft }}>
          In your words
        </label>
        <input
          id="home-intention"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder={example}
          className={`home-sophia-input w-full rounded-[14px] border bg-white/[0.06] px-4 py-2.5 text-white outline-none focus:border-white/40 ${TYPE.bodyL}`}
          style={{ borderColor: theme.card.divider, ['--ph' as string]: soft }}
        />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onSave({ focus, text: text.trim() || example, setAt: new Date().toISOString() })}
          className={`h-11 rounded-[22px] px-6 font-medium transition-opacity hover:opacity-90 ${TYPE.body}`}
          style={{ background: theme.reading.cta, color: theme.reading.ctaText }}
        >
          Save intention
        </button>
        {current && (
          <button type="button" onClick={() => onSave(null)} className={`text-white/70 hover:text-white ${TYPE.body}`}>
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
