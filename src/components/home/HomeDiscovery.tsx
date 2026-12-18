import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, X } from 'lucide-react';
import { dateKey, getActivities, logActivity } from '@/lib/activityLog';
import { saveInsight } from '@/lib/insights';
import type { CitedRef, Discovery } from '@/lib/home/discoveries';
import { BookIcon } from './homeIcons';
import { ThreadIcon } from '@/components/discovery/ThreadIcon';
import { homeEvent } from './HomeStartHere';
import { DEEP_DIVE_PLAN } from '@/lib/home/deepDivePlan';
import { TYPE, type HomeTheme } from './homeTheme';

type T = { theme: HomeTheme; discovery: Discovery };

const cardClass = 'flex w-full flex-col overflow-hidden rounded-[28px] border px-[30px] py-7 max-sm:px-5';
const cardStyle = (theme: HomeTheme) => ({ background: theme.constellation.bg, borderColor: theme.card.border });

/** Opens a cited passage in the Bible */
function useOpenRef() {
  const navigate = useNavigate();
  return (c: CitedRef) => navigate('/bible', { state: { initialReference: c.ref } });
}

/** The verse with its key phrase in bold */
function Emphasised({ text, emphasis }: { text: string; emphasis: string }) {
  const i = text.indexOf(emphasis);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <strong className="font-semibold">{emphasis}</strong>
      {text.slice(i + emphasis.length)}
    </>
  );
}

// ============ Hero: in place of Today's reading ============

export function DiscoveryHero({ theme, discovery, name }: T & { name: string }) {
  const t = theme.today;
  const openRef = useOpenRef();
  const [reading, setReading] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = () => {
    if (saved) return;
    saveInsight({
      title: discovery.thread.title,
      content: `${discovery.lede.join(' ')}\n\n${discovery.thread.rows.map(r => `${r.from} → ${r.to} (${r.cite.label})`).join('\n')}`,
      theme: 'Who God is',
      tags: [discovery.verse.cite.label],
      source: { type: 'reflection', reference: discovery.verse.cite.label },
    });
    setSaved(true);
    window.dispatchEvent(new Event('home:progress'));
  };

  return (
    <section className="flex w-full flex-col items-center px-[50px] text-center max-lg:px-0">
      <p className={TYPE.label} style={{ color: t.text }}>
        YOUR FIRST DISCOVERY
      </p>
      <span className="h-1" />
      <p className={TYPE.small} style={{ color: t.soft }}>
        {`Welcome${name ? `, ${name}` : ''}. Something new in a passage you know.`}
      </p>
      <span className="h-3" />
      <h2 className={TYPE.display} style={{ color: t.text }}>
        {discovery.title}
      </h2>
      <span className="h-6" />
      <blockquote className={`max-w-[600px] ${TYPE.heading}`} style={{ color: t.text }}>
        “<Emphasised text={discovery.verse.text} emphasis={discovery.verse.emphasis} />”
      </blockquote>
      <span className="h-2" />
      <button type="button" onClick={() => openRef(discovery.verse.cite)} className={`underline-offset-4 hover:underline ${TYPE.label}`} style={{ color: t.soft }}>
        {discovery.verse.cite.label} · Berean Standard Bible
      </button>
      <span className="h-5" />
      <div className="flex max-w-[560px] flex-col gap-3">
        {discovery.lede.map(p => (
          <p key={p.slice(0, 20)} className={TYPE.bodyL} style={{ color: t.text }}>
            {p}
          </p>
        ))}
      </div>
      <span className="h-6" />
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={() => setReading(true)} className={`h-11 rounded-[22px] px-7 font-medium transition-opacity hover:opacity-90 ${TYPE.body}`} style={{ background: theme.reading.cta, color: theme.reading.ctaText }}>
          {`Read the full discovery · ${discovery.minutes} min`}
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saved}
          className={`h-11 rounded-[22px] border px-6 font-medium text-white transition-colors hover:bg-white/[0.08] disabled:opacity-70 ${TYPE.body}`}
          style={{ borderColor: 'rgba(255,255,255,0.3)' }}
        >
          {saved ? 'Saved to your insights' : 'Save as an insight'}
        </button>
      </div>

      {createPortal(reading && <DiscoveryReader discovery={discovery} onClose={() => setReading(false)} />, document.body)}
    </section>
  );
}

// ============ The thread, side by side ============

export function DiscoveryThread({ theme, discovery }: T) {
  const openRef = useOpenRef();
  const { thread } = discovery;
  const soft = theme.portraits.desc;

  return (
    <section className={`${cardClass} gap-4`} style={cardStyle(theme)} aria-label={thread.title}>
      <div className="flex flex-col gap-1">
        <h3 className={TYPE.heading} style={{ color: theme.card.title }}>
          {thread.title}
        </h3>
        <p className={TYPE.body} style={{ color: soft }}>
          {thread.sub}
        </p>
      </div>

      <ul className="flex flex-col">
        {thread.rows.map(r =>
          !r.from ? (
            <li key={r.to} className="flex items-start gap-4 border-t py-3" style={{ borderColor: theme.card.divider }}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full border" style={{ borderColor: theme.reading.fill, color: theme.reading.fill }}>
                <ThreadIcon name={r.icon} size={20} />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className={`font-medium text-white ${TYPE.bodyL}`}>{r.to}</span>
                  <button type="button" onClick={() => openRef(r.cite)} className={`underline decoration-dotted underline-offset-4 hover:decoration-solid ${TYPE.small}`} style={{ color: theme.reading.fill }}>
                    {r.cite.label}
                  </button>
                </span>
                <span className={TYPE.small} style={{ color: soft }}>
                  {r.note}
                </span>
              </span>
            </li>
          ) : (
          <li key={r.to} className="grid grid-cols-[minmax(0,1fr)_28px_minmax(0,1.5fr)] items-center gap-2 border-t py-3" style={{ borderColor: theme.card.divider }}>
            <span className="flex flex-col text-right">
              <span className={TYPE.bodyL} style={{ color: soft, opacity: 0.85 }}>
                {r.from}
              </span>
              <span className={TYPE.small} style={{ color: soft, opacity: 0.6 }}>
                expected heir
              </span>
            </span>
            <span className="text-center text-[18px]" style={{ color: theme.reading.fill }} aria-hidden>
              →
            </span>
            <span className="flex flex-col">
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className={`font-medium text-white ${TYPE.bodyL}`}>{r.to}</span>
                <button type="button" onClick={() => openRef(r.cite)} className={`underline decoration-dotted underline-offset-4 hover:decoration-solid ${TYPE.small}`} style={{ color: theme.reading.fill }}>
                  {r.cite.label}
                </button>
              </span>
              <span className={TYPE.small} style={{ color: soft }}>
                {r.note}
              </span>
            </span>
          </li>
          )
        )}
      </ul>

      <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-[18px] px-5 py-4" style={{ background: theme.reading.button }}>
        <span className={`text-white ${TYPE.heading}`}>{thread.end.title}</span>
        <span className={`flex gap-3 ${TYPE.small}`}>
          {thread.end.cites.map(c => (
            <button key={c.label} type="button" onClick={() => openRef(c)} className="text-white underline underline-offset-4">
              {c.label}
            </button>
          ))}
        </span>
      </div>
    </section>
  );
}

// ============ Teach this (for people who lead) ============

export function DiscoveryTeach({ theme, discovery, reason }: T & { reason: string }) {
  const { teach } = discovery;
  const soft = theme.portraits.desc;
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async () => {
    const text = `${teach.title}: 45-minute small group\n${teach.outline.map((o, i) => `${i + 1}. ${o.step} (${o.minutes} min)`).join('\n')}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied('Copied');
    } catch {
      setCopied('Copy not available');
    }
    window.setTimeout(() => setCopied(null), 1800);
  };

  return (
    <section className={`${cardClass} gap-4`} style={cardStyle(theme)}>
      <div className="flex flex-col gap-1">
        <h3 className={TYPE.heading} style={{ color: theme.card.title }}>
          Teach this
        </h3>
        <p className={TYPE.small} style={{ color: soft, opacity: 0.8 }}>
          {reason}
        </p>
      </div>
      <p className={TYPE.bodyL} style={{ color: soft }}>
        {teach.summary}
      </p>
      <ol className="flex flex-col">
        {teach.outline.map((o, i) => (
          <li key={o.step} className={`flex items-baseline justify-between gap-3 border-t py-2.5 text-white ${TYPE.body}`} style={{ borderColor: theme.card.divider }}>
            <span>
              <span style={{ color: soft, opacity: 0.7 }}>{i + 1}. </span>
              {o.step}
            </span>
            <span className={`shrink-0 ${TYPE.small}`} style={{ color: soft, opacity: 0.8 }}>
              {o.minutes} min
            </span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => homeEvent('home:ask-sophia', `Build a full small-group leader guide from this outline on "${teach.title}": ${teach.outline.map(o => o.step).join('; ')}. Include discussion questions and the key passages.`)}
          className={`h-11 rounded-[22px] px-6 font-medium transition-opacity hover:opacity-90 ${TYPE.body}`}
          style={{ background: theme.reading.cta, color: theme.reading.ctaText }}
        >
          Build the full leader guide
        </button>
        <button type="button" onClick={copy} className={`h-11 rounded-[22px] border px-6 font-medium text-white transition-colors hover:bg-white/[0.08] ${TYPE.body}`} style={{ borderColor: 'rgba(255,255,255,0.3)' }}>
          {copied ?? 'Copy outline'}
        </button>
      </div>
    </section>
  );
}

// ============ The 30-day plan of deep dives (left column) ============

/** How many upcoming days to list under today */
const UPCOMING = 4;

export function DiscoveryJourney({ theme, day }: { theme: HomeTheme; day: number }) {
  const plan = DEEP_DIVE_PLAN;
  const openRef = useOpenRef();
  const p = theme.path;
  const total = plan.days.length;
  const shown = plan.days.slice(day - 1, day - 1 + UPCOMING + 1);
  const remaining = total - (day - 1) - shown.length;

  return (
    <section
      data-tour="curriculum-card"
      className="flex w-full shrink-0 flex-col gap-4 overflow-hidden rounded-[27px] border p-5"
      style={{ background: theme.glass.bg, borderColor: theme.glass.border, color: theme.glass.text }}
    >
      <div className="flex items-center gap-4">
        <span className="flex size-[52px] shrink-0 items-center justify-center rounded-full" style={{ background: p.badge }}>
          <BookIcon size={24} strokeWidth={1.65} color={p.icon} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={`truncate ${TYPE.lead}`} style={{ color: p.title }}>
            {plan.title}
          </span>
          <span className={TYPE.body} style={{ color: p.sub }}>
            Day {day} of {total}
          </span>
        </span>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: theme.reading.track }} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={day} aria-label="Journey progress">
        <span className="block h-full rounded-full" style={{ width: `${(day / total) * 100}%`, background: theme.reading.fill }} />
      </div>

      <ul className="flex flex-col">
        {shown.map((d, i) => (
          <li key={d.title}>
            <button type="button" onClick={() => openRef(d.cite)} className="group grid w-full grid-cols-[56px_minmax(0,1fr)_16px] items-baseline gap-2 border-t py-2.5 text-left" style={{ borderColor: theme.card.divider }}>
              <span className={`font-semibold ${TYPE.small}`} style={{ color: i === 0 ? theme.reading.fill : p.sub }}>
                {i === 0 ? 'Today' : `Day ${day + i}`}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className={`truncate ${TYPE.body}`}>{d.title}</span>
                <span className={TYPE.small} style={{ color: p.sub }}>
                  {d.cite.label}
                </span>
              </span>
              <ChevronRight className="size-4 self-center text-white/40 group-hover:text-white" />
            </button>
          </li>
        ))}
      </ul>
      {remaining > 0 && (
        <p className={TYPE.small} style={{ color: p.sub }}>
          {remaining} more days, one passage a day
        </p>
      )}
    </section>
  );
}

// ============ The full discovery ============

function DiscoveryReader({ discovery, onClose }: { discovery: Discovery; onClose: () => void }) {
  const openRef = useOpenRef();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    // Reading it counts as study, once a day
    const refId = `discovery:${discovery.id}:${dateKey(new Date())}`;
    if (!getActivities().some(e => e.refId === refId)) logActivity({ type: 'study', label: discovery.thread.title, refId });
    return () => window.removeEventListener('keydown', onKey);
  }, [discovery, onClose]);

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-[#0A0A0A] font-sans text-white" role="dialog" aria-modal="true" aria-label={discovery.thread.title}>
      <div className="sticky top-0 flex items-center justify-between bg-[#0A0A0A]/90 px-6 py-4 backdrop-blur">
        <span className="text-xs uppercase tracking-[0.2em] text-white/45">Discovery · {discovery.minutes} min</span>
        <button type="button" onClick={onClose} className="flex size-9 items-center justify-center rounded-full text-white/60 hover:bg-white/[0.06] hover:text-white" aria-label="Close">
          <X className="size-5" />
        </button>
      </div>

      <article className="mx-auto flex max-w-[640px] flex-col gap-10 px-6 pb-24 pt-6">
        <header className="flex flex-col gap-5">
          <h1 className="font-playfair text-[40px] leading-[1.1] tracking-[-0.5px] max-sm:text-[30px]">{discovery.thread.title}</h1>
          <blockquote className="border-l-2 border-white/25 pl-5 font-playfair text-[21px] leading-[1.5] text-white/90">
            “<Emphasised text={discovery.verse.text} emphasis={discovery.verse.emphasis} />”
            <button type="button" onClick={() => openRef(discovery.verse.cite)} className="mt-2 block font-sans text-[13px] uppercase tracking-[0.1em] text-white/55 hover:text-white">
              {discovery.verse.cite.label} · BSB
            </button>
          </blockquote>
        </header>

        {discovery.sections.map(s => (
          <section key={s.heading} className="flex flex-col gap-3">
            <h2 className="font-playfair text-[26px] leading-[1.25]">{s.heading}</h2>
            <p className="text-[17px] leading-[1.7] text-white/85">{s.body}</p>
            {s.cites && (
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
                {s.cites.map(c => (
                  <button key={c.label} type="button" onClick={() => openRef(c)} className="text-white/60 underline decoration-dotted underline-offset-4 hover:text-white">
                    {c.label}
                  </button>
                ))}
              </p>
            )}
          </section>
        ))}

        <footer className="flex flex-col gap-4 rounded-[24px] border border-white/[0.12] bg-white/[0.04] p-6">
          <p className="font-playfair text-[22px] leading-[1.35]">{discovery.closingQuestion}</p>
          <button
            type="button"
            onClick={() => {
              onClose();
              const reflect = discovery.steps.find(st => st.kind === 'sophia');
              homeEvent('home:ask-sophia', reflect && reflect.kind === 'sophia' ? reflect.prompt : discovery.closingQuestion);
            }}
            className="h-11 self-start rounded-[22px] bg-white px-6 text-[14px] font-medium text-black hover:bg-white/90"
          >
            Reflect with Sophia
          </button>
          <p className="text-[13px] text-white/50">Every reference opens the passage in context. Scripture from the Berean Standard Bible.</p>
        </footer>
      </article>
    </div>
  );
}
