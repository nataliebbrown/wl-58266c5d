// ============ Journal: People ============
//
// The people you pray for: what they're facing, prayers still being prayed, prayers answered (a
// record of God's faithfulness), and gentle reminders to ask how things went. Private: kept on
// this device and never sent to Sophia.

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'framer-motion';
import { Check, HandHeart, Plus, Trash2, UserRound } from 'lucide-react';
import { PEOPLE_EVENT, addPerson, addRequest, answerRequest, followUps, followedUp, getPeople, removePerson, removeRequest, reopenRequest, updatePerson, type Person } from '@/lib/wholeness/people';
import { prayForPerson } from '@/lib/wholeness/practiceGuides';
import { GuidedPracticePlayer } from '@/components/today/GuidedPracticePlayer';
import { CrisisCard } from '@/components/safety/CrisisCard';
import type { GuidedPractice } from '@/lib/today/guided';

export function usePeople(): Person[] {
  const [people, setPeople] = useState(() => getPeople());
  useEffect(() => {
    const on = () => setPeople(getPeople());
    window.addEventListener(PEOPLE_EVENT, on);
    return () => window.removeEventListener(PEOPLE_EVENT, on);
  }, []);
  return people;
}

const ago = (iso?: string) => {
  if (!iso) return 'Not prayed for yet';
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return days <= 0 ? 'Prayed for today' : days === 1 ? 'Prayed for yesterday' : `Prayed for ${days} days ago`;
};

export function PeopleList({ selected, onSelect }: { selected: string | null; onSelect: (id: string) => void }) {
  const people = usePeople();
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const nudges = followUps();
  const add = () => {
    if (!name.trim()) return;
    const p = addPerson(name, relation);
    setName('');
    setRelation('');
    onSelect(p.id);
  };
  return (
    <div className="flex flex-col gap-1" data-testid="journal-people">
      <form
        onSubmit={e => {
          e.preventDefault();
          add();
        }}
        className="mb-2 flex flex-col gap-1.5 rounded-xl border border-foreground/10 p-2.5"
      >
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Add someone to pray for" aria-label="Name" className="rounded-lg bg-transparent px-2 py-1.5 text-[14px] outline-none placeholder:text-foreground/40" />
        {name.trim() && (
          <div className="flex gap-1.5">
            <input value={relation} onChange={e => setRelation(e.target.value)} placeholder="How you know them (optional)" aria-label="How you know them" className="min-w-0 flex-1 rounded-lg bg-foreground/[0.04] px-2 py-1.5 text-[13px] outline-none placeholder:text-foreground/40" />
            <button type="submit" className="flex items-center gap-1 rounded-full bg-foreground px-3 text-[12px] font-medium text-background">
              <Plus className="size-3.5" /> Add
            </button>
          </div>
        )}
      </form>
      {people.length === 0 ? (
        <p className="px-3 py-2 text-[13px] leading-relaxed text-foreground/50">“First of all, that petitions, prayers, intercessions, and thanksgivings be offered for everyone” (1 Timothy 2:1). Add the people you carry. One will come up each day in your Pray practice.</p>
      ) : (
        people.map(p => {
          const praying = p.requests.filter(r => !r.answeredAt).length;
          const nudge = nudges.some(n => n.person.id === p.id);
          return (
            <button key={p.id} type="button" onClick={() => onSelect(p.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${selected === p.id ? 'bg-foreground/[0.08]' : 'hover:bg-foreground/[0.04]'}`}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground/[0.06] text-[14px] font-medium text-foreground/70">{p.name.slice(0, 1).toUpperCase()}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[14px] font-medium text-foreground">{p.name}</span>
                <span className="truncate text-[12px] text-foreground/50">{[p.relation, praying ? `${praying} still praying` : null].filter(Boolean).join(' · ') || ago(p.lastPrayed)}</span>
              </span>
              {nudge && <span className="size-2 shrink-0 rounded-full bg-[#3977C4] dark:bg-[#79A4D8]" aria-label="Something to follow up" />}
            </button>
          );
        })
      )}
    </div>
  );
}

export function PersonDetail({ id, onRemoved }: { id: string | null; onRemoved: () => void }) {
  const people = usePeople();
  const person = people.find(p => p.id === id) ?? people[0];
  const [request, setRequest] = useState('');
  const [answering, setAnswering] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [praying, setPraying] = useState<GuidedPractice | null>(null);
  const [confirm, setConfirm] = useState(false);
  if (!person)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
        <UserRound className="size-8 text-foreground/25" />
        <p className="max-w-sm text-[14px] leading-relaxed text-foreground/55">Add someone you’re praying for. Their requests, and God’s answers, will be kept here.</p>
      </div>
    );
  const open = person.requests.filter(r => !r.answeredAt);
  const answered = person.requests.filter(r => r.answeredAt);
  const nudges = followUps().filter(n => n.person.id === person.id);
  const date = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  return (
    <div className="mx-auto flex max-w-xl flex-col px-6 py-8" data-testid="person-detail">
      <input value={person.name} onChange={e => updatePerson(person.id, { name: e.target.value })} aria-label="Name" className="bg-transparent font-serif text-3xl text-foreground outline-none" />
      <input value={person.relation ?? ''} onChange={e => updatePerson(person.id, { relation: e.target.value })} placeholder="How you know them" aria-label="How you know them" className="mt-1 bg-transparent text-[14px] text-foreground/60 outline-none placeholder:text-foreground/35" />
      <p className="mt-1 text-[12px] text-foreground/45">{ago(person.lastPrayed)}</p>

      <button
        type="button"
        onClick={() => setPraying(prayForPerson(person) ?? null)}
        className="mt-5 inline-flex items-center gap-2 self-start rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background hover:opacity-90"
      >
        <HandHeart className="size-4" /> Pray for {person.name} now
      </button>

      {nudges.map(n => (
        <div key={n.request.id} className="mt-5 flex items-start gap-3 rounded-2xl bg-[#3977C4]/10 px-4 py-3 text-[14px] text-foreground/80">
          <span className="flex-1">
            You’ve been praying about “{n.request.text}” since {date(n.request.at)}. Ask {person.name} how it’s going?
          </span>
          <button type="button" onClick={() => followedUp(person.id, n.request.id)} className="shrink-0 text-[13px] text-foreground/60 hover:text-foreground">
            Done
          </button>
        </div>
      ))}

      <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Still praying</p>
      <form
        onSubmit={e => {
          e.preventDefault();
          addRequest(person.id, request);
          setRequest('');
        }}
        className="mt-2 flex gap-2"
      >
        <input value={request} onChange={e => setRequest(e.target.value)} placeholder="What are they facing?" aria-label="New prayer request" className="min-w-0 flex-1 rounded-xl border border-foreground/10 bg-transparent px-3 py-2 text-[14px] outline-none focus:border-foreground/25" />
        <button type="submit" disabled={!request.trim()} className="rounded-full border border-foreground/15 px-3 text-[13px] text-foreground/75 hover:bg-foreground/[0.05] disabled:opacity-40">
          Add
        </button>
      </form>
      <ul className="mt-2 flex flex-col">
        {open.map(r => (
          <li key={r.id} className="border-b border-foreground/[0.06] py-2.5">
            <div className="flex items-start gap-3">
              <span className="flex-1 text-[15px] text-foreground/85">
                {r.text} <span className="text-[12px] text-foreground/40">· {date(r.at)}</span>
              </span>
              <button type="button" onClick={() => (setAnswering(r.id), setAnswer(''))} className="shrink-0 text-[13px] text-foreground/60 hover:text-foreground">
                Answered
              </button>
              <button type="button" onClick={() => removeRequest(person.id, r.id)} aria-label="Remove" className="shrink-0 text-foreground/30 hover:text-foreground">
                <Trash2 className="size-3.5" />
              </button>
            </div>
            {answering === r.id && (
              <form
                onSubmit={e => {
                  e.preventDefault();
                  answerRequest(person.id, r.id, answer);
                  setAnswering(null);
                }}
                className="mt-2 flex gap-2"
              >
                <input autoFocus value={answer} onChange={e => setAnswer(e.target.value)} placeholder="How did God answer? (optional)" className="min-w-0 flex-1 rounded-xl border border-foreground/10 bg-transparent px-3 py-2 text-[14px] outline-none" />
                <button type="submit" className="rounded-full bg-foreground px-3 text-[13px] font-medium text-background">
                  Save
                </button>
              </form>
            )}
          </li>
        ))}
        {open.length === 0 && <li className="py-2 text-[13px] text-foreground/45">Nothing yet. Add what they’re facing, and pray.</li>}
      </ul>

      {answered.length > 0 && (
        <>
          <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Answered</p>
          <ul className="mt-2 flex flex-col">
            {answered.map(r => (
              <li key={r.id} className="flex items-start gap-3 border-b border-foreground/[0.06] py-2.5">
                <Check className="mt-1 size-4 shrink-0 text-hl-green" />
                <span className="flex-1 text-[15px] text-foreground/80">
                  {r.text}
                  {r.answer && <span className="mt-0.5 block font-serif italic text-foreground/65">{r.answer}</span>}
                  <span className="mt-0.5 block text-[12px] text-foreground/40">Answered {date(r.answeredAt!)}</span>
                </span>
                <button type="button" onClick={() => reopenRequest(person.id, r.id)} className="shrink-0 text-[12px] text-foreground/45 hover:text-foreground">
                  Still praying
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Notes</p>
      <textarea
        value={person.notes ?? ''}
        onChange={e => updatePerson(person.id, { notes: e.target.value })}
        rows={3}
        placeholder="Anything you want to remember about them"
        className="mt-2 w-full resize-y rounded-xl border border-foreground/10 bg-transparent px-3 py-2 text-[14px] outline-none focus:border-foreground/25"
      />
      <CrisisCard text={[person.notes ?? '', ...open.map(r => r.text)].join('. ')} />

      <div className="mt-8 text-[13px] text-foreground/50">
        {confirm ? (
          <span className="flex items-center gap-3">
            Remove {person.name} and their requests?
            <button type="button" onClick={() => (removePerson(person.id), setConfirm(false), onRemoved())} className="text-foreground/80 hover:text-foreground">
              Remove
            </button>
            <button type="button" onClick={() => setConfirm(false)}>Keep</button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirm(true)} className="hover:text-foreground">
            Remove from People
          </button>
        )}
      </div>
      <p className="mt-6 text-[12px] text-foreground/40">Private: kept on this device, never shared with Sophia.</p>

      {createPortal(<AnimatePresence>{praying && <GuidedPracticePlayer key={praying.name} practice={praying} onClose={() => setPraying(null)} />}</AnimatePresence>, document.body)}
    </div>
  );
}
