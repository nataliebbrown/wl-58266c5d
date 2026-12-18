// ============ A Behind the Text journal page ============
//
// One page per teaching (and per chapter recap): Sophia's questions with your
// answers, and your debrief, all editable here. Opens back into the Bible.

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Trash2 } from 'lucide-react';
import { getLocalTeaching } from '@/lib/teaching/generate';
import { getSession, saveAnswer, saveDebrief, type TeachingSession } from '@/lib/teaching/session';
import { trashItem } from '@/lib/journal/organize';
import { CrisisCard } from '@/components/safety/CrisisCard';

export function TeachingJournalPage({ sessionId, onDelete }: { sessionId: string; onDelete: () => void }) {
  const navigate = useNavigate();
  const [session, setSession] = useState<TeachingSession | null>(() => getSession(sessionId));
  if (!session) return <p className="text-sm text-foreground/50">This page couldn’t be found.</p>;
  const teaching = session.kind === 'teaching' ? getLocalTeaching(session.id) : null;
  const when = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '');
  const answer = (key: string, v: string) => setSession(saveAnswer(session.id, key, v) ?? session);
  const debrief = (change: Parameters<typeof saveDebrief>[1]) => setSession(saveDebrief(session.id, change) ?? session);

  const questions = teaching
    ? [...teaching.stops.filter(s => s.question).map(s => ({ key: s.id, q: s.question!, where: s.title })), ...(teaching.god.question ? [{ key: 'god', q: teaching.god.question, where: teaching.god.title }] : [])]
    : [
        { key: 'sum', q: `In one or two sentences: what does ${session.label} show you about God?`, where: 'Sum it up' },
        { key: 'carry', q: `Which verse from ${session.label} do you want to carry into this week, and why?`, where: 'Carry it with you' },
        { key: 'respond', q: `Respond to God for what He showed you in ${session.label}.`, where: 'Respond' },
      ];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3977C4] dark:text-[#79A4D8]">Behind the Text with Sophia · {session.label}</p>
        <h3 className="mt-1 font-playfair text-[22px] leading-snug text-foreground">{teaching?.title ?? session.title}</h3>
        <p className="mt-1 text-[12px] text-foreground/45">
          Started {when(session.startedAt)}
          {session.completedAt ? ` · Finished ${when(session.completedAt)}` : ''}
        </p>
      </div>

      <section className="flex flex-col gap-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/50">{teaching ? 'Sophia asked' : 'Recap'}</p>
        {questions.map(x => (
          <Field key={x.key} label={x.where} prompt={x.q} value={session.answers[x.key] ?? ''} onSave={v => answer(x.key, v)} />
        ))}
      </section>

      {teaching && (
        <section className="flex flex-col gap-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/50">Debrief{session.debriefDone ? '' : ' (not finished yet)'}</p>
          {teaching.debrief.remember.map((r, i) =>
            session.debrief.skipped.includes(`remember-${i}`) ? null : (
              <Field key={i} label="Remember" prompt={r.prompt} value={session.debrief.remember[i] ?? ''} onSave={v => debrief(d => void (d.remember[i] = v))} />
            )
          )}
          {teaching.debrief.word && !session.debrief.skipped.includes('word') && (
            <Field
              label={`One word · ${teaching.debrief.word.translit} (${teaching.debrief.word.original})`}
              prompt="What does this word show you about God?"
              value={session.debrief.word ?? ''}
              onSave={v => debrief(d => void (d.word = v))}
            />
          )}
          {teaching.debrief.connect && !session.debrief.skipped.includes('connect') && (
            <Field label={`Connect · ${teaching.debrief.connect.label}`} prompt={teaching.debrief.connect.prompt} value={session.debrief.connect ?? ''} onSave={v => debrief(d => void (d.connect = v))} />
          )}
          {!session.debrief.skipped.includes('respond') && (
            <Field label="Respond" prompt={teaching.debrief.respond} value={session.debrief.respond ?? ''} onSave={v => debrief(d => void (d.respond = v))} />
          )}
        </section>
      )}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            navigate('/bible', {
              state:
                session.kind === 'teaching' && session.start
                  ? { initialReference: { book: session.book, chapter: session.chapter }, teach: { book: session.book, chapter: session.chapter, start: session.start, end: session.end } }
                  : { initialReference: { book: session.book, chapter: session.chapter } },
            })
          }
          className="flex h-9 items-center gap-1.5 rounded-full border border-foreground/20 px-4 text-[13px] font-medium hover:bg-foreground/[0.05]"
        >
          <BookOpen className="size-4" /> Open in the Bible
        </button>
        <button
          type="button"
          onClick={() => {
            // To Recently deleted (restorable for 30 days)
            trashItem(`teaching:${session.id}`, session.kind === 'chapter' ? session.title : `${session.label} · ${session.title}`);
            onDelete();
          }}
          className="flex items-center gap-1 text-[12px] text-foreground/40 hover:text-foreground/70"
        >
          <Trash2 className="size-3.5" /> Delete page
        </button>
      </div>
    </div>
  );
}

function Field({ label, prompt, value, onSave }: { label: string; prompt: string; value: string; onSave: (v: string) => void }) {
  const [text, setText] = useState(value);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-[12px] text-foreground/45">{label}</p>
      <p className="text-[14px] leading-relaxed text-foreground/85">{prompt}</p>
      <textarea
        value={text}
        onChange={e => {
          const v = e.target.value;
          setText(v);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => onSave(v), 600);
        }}
        rows={2}
        placeholder="Not answered yet"
        className="w-full resize-y rounded-xl border border-foreground/15 bg-transparent px-3 py-2 font-scripture text-[15px] leading-relaxed text-foreground outline-none placeholder:text-foreground/30 focus:border-foreground/35"
      />
      <CrisisCard text={text} />
    </div>
  );
}
