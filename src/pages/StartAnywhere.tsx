// ============ Start wherever you like ============
//
// Where "Start wherever you want" leads. One open question (type a verse, a question, or how you're
// feeling) and three ways to browse: the Bible as a library, what you're feeling, and the big
// questions. A passage opens in the Bible with Sophia's read-or-study choice; a question opens a
// conversation with her. (The feelings here are a simple start; a fuller feelings feature may follow.)

import { lazy, Suspense, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookOpen, MessageCircle, X } from 'lucide-react';
import { DarkModeContext } from '@/components/layout/DarkModeContext';
import { TYPE } from '@/components/home/homeTheme';
import type { StartGuide } from '@/components/bible/PlanStartChoice';
import { getQuizData } from '@/lib/onboardingState';
import { getBookFocus } from '@/lib/home/bookFocus';
import type { BibleReference } from '@/lib/bibleApi';
import { queueReadingTour } from '@/lib/reading/readingStart';
import { FEELINGS, QUESTIONS, SECTIONS, firstTab, startChapter, understand, type Feeling, type Understood } from '@/lib/start/startAnywhere';

const NoiseOrb = lazy(() => import('@/components/NoiseOrb'));

type Tab = 'books' | 'feelings' | 'questions';
const TABS: { id: Tab; label: string }[] = [
  { id: 'books', label: 'Books' },
  { id: 'feelings', label: 'What you’re feeling' },
  { id: 'questions', label: 'Big questions' },
];

const refLabel = (r: BibleReference) => `${r.book === 'Psalms' ? 'Psalm' : r.book} ${r.chapter}${r.verse ? `:${r.verse}` : ''}`;

export default function StartAnywhere() {
  const navigate = useNavigate();
  const quiz = useMemo(() => getQuizData(), []);
  const first = firstTab(quiz?.spiritualBackground, quiz?.learningStyle, quiz?.currentSeason);
  const [tab, setTab] = useState<Tab>(first);
  const tabs = [...TABS].sort((a, b) => Number(b.id === first) - Number(a.id === first));

  const [text, setText] = useState('');
  const [result, setResult] = useState<Understood | null>(null);
  const [book, setBook] = useState<string | null>(null);
  const [feeling, setFeeling] = useState<Feeling | null>(null);

  /** A passage opens in the Bible, with Sophia's "why this" and the choice to read or study */
  const open = (ref: BibleReference, guide: StartGuide) => {
    queueReadingTour(false);
    navigate('/bible', { state: { initialReference: ref, startWith: guide } });
  };
  const openBook = (name: string, chapter = startChapter(name)) => {
    const f = getBookFocus(name);
    open({ book: name, chapter }, { label: refLabel({ book: name, chapter }), title: f?.title ?? name, about: f?.reflection ?? '' });
  };
  const ask = (q: string) => navigate('/talk', { state: { ask: q } });

  const submit = () => {
    const u = understand(text);
    if (!u) return;
    if (u.kind === 'passage') {
      const f = getBookFocus(u.ref.book);
      return open(u.ref, { label: 'Your passage', title: u.label, about: f ? `${f.title}. ${f.reflection}` : '' });
    }
    if (u.kind === 'question') return ask(u.text);
    if (u.kind === 'feeling') {
      setTab('feelings');
      setFeeling(u.feeling);
    }
    setResult(u);
  };

  return (
    <DarkModeContext.Provider value>
      <div className="dark fixed inset-0 overflow-y-auto text-white" style={{ background: 'radial-gradient(ellipse at 50% 0%, #3b3044 0%, #231c2b 45%, #130f19 100%)' }}>
        <div className="mx-auto flex min-h-full max-w-[920px] flex-col px-5 pb-12 pt-6 sm:px-8">
          <header className="flex items-center justify-between gap-3">
            <p className={`${TYPE.label} text-white/70`}>Start wherever you like</p>
            <button
              type="button"
              onClick={() => {
                queueReadingTour(false);
                navigate('/dashboard');
              }}
              className={`rounded-full bg-white/10 px-3.5 py-1.5 text-white/85 hover:bg-white/15 ${TYPE.small}`}
            >
              Not now, take me Home
            </button>
          </header>

          {/* The open question */}
          <div className="mt-10 flex flex-col items-center text-center">
            <Suspense fallback={<div className="size-16 rounded-full bg-white/10" />}>
              <NoiseOrb size={64} preset="white" noiseIntensity={0.3} speed={0.6} />
            </Suspense>
            <h1 className={`${TYPE.display} mt-5 max-w-[640px]`}>Where would you like to start?</h1>
            <p className={`${TYPE.bodyL} mt-2 text-white/75`}>A book, a question, or whatever’s on your mind.</p>
            <form
              onSubmit={e => {
                e.preventDefault();
                submit();
              }}
              className="mt-6 flex w-full max-w-[640px] items-center gap-2 rounded-[26px] border border-white/15 bg-white/[0.07] p-2 pl-5"
            >
              <input
                value={text}
                onChange={e => {
                  setText(e.target.value);
                  setResult(null);
                }}
                placeholder="Type a verse, a question, or how you’re feeling"
                aria-label="Where would you like to start?"
                className={`min-w-0 flex-1 bg-transparent py-2.5 text-white outline-none placeholder:text-white/40 ${TYPE.bodyL}`}
              />
              <button type="submit" disabled={!text.trim()} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-[#111] disabled:opacity-30" aria-label="Go">
                <ArrowRight className="size-4" />
              </button>
            </form>
            {/* A word that isn't a passage, a feeling or a question: ask Sophia about it */}
            {result?.kind === 'topic' && (
              <button type="button" onClick={() => ask(`Can you tell me what the Bible says about ${result.text}?`)} className={`mt-3 flex items-center gap-2 rounded-full border border-white/25 px-4 py-2 text-white/90 hover:bg-white/10 ${TYPE.body}`}>
                <MessageCircle className="size-4" /> Ask Sophia what the Bible says about “{result.text}”
              </button>
            )}
          </div>

          {/* Three ways to browse */}
          <div role="tablist" aria-label="Ways to browse" className="mx-auto mt-10 flex flex-wrap justify-center gap-1 rounded-full bg-white/[0.06] p-1">
            {tabs.map(t => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`rounded-full px-4 py-1.5 transition-colors ${TYPE.body} ${tab === t.id ? 'bg-white text-[#111]' : 'text-white/75 hover:text-white'}`}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-8">
            {/* ---------- The Bible as a library ---------- */}
            {tab === 'books' && (
              <div className="flex flex-col gap-7">
                {SECTIONS.map(sec => (
                  <section key={sec.id}>
                    <div className="flex items-baseline gap-2.5">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ background: sec.colour }} aria-hidden />
                      <h2 className={TYPE.heading}>{sec.name}</h2>
                    </div>
                    <p className={`${TYPE.small} mt-1 text-white/60`}>{sec.about}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {sec.books.map(b => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBook(x => (x === b ? null : b))}
                          aria-pressed={book === b}
                          className={`rounded-xl border px-3 py-1.5 transition-colors ${TYPE.body}`}
                          style={{ borderColor: book === b ? sec.colour : `${sec.colour}55`, background: book === b ? `${sec.colour}40` : `${sec.colour}14` }}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                    <AnimatePresence>
                      {book && sec.books.includes(book) && (
                        <motion.div key={book} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                          <BookCard name={book} colour={sec.colour} onOpen={openBook} onClose={() => setBook(null)} />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </section>
                ))}
              </div>
            )}

            {/* ---------- What you're feeling ---------- */}
            {tab === 'feelings' && (
              <div className="flex flex-col items-center">
                <p className={`${TYPE.body} mb-5 text-white/70`}>Whatever you’re feeling, the Bible has words for it.</p>
                <div className="flex max-w-[760px] flex-wrap justify-center gap-2.5">
                  {FEELINGS.map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFeeling(x => (x?.id === f.id ? null : f))}
                      aria-pressed={feeling?.id === f.id}
                      className={`rounded-full px-4 py-2 font-medium text-[#1b1520] transition-transform hover:scale-105 ${TYPE.body} ${feeling?.id === f.id ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1b1520]' : ''}`}
                      style={{ background: f.colour }}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
                <AnimatePresence mode="wait">
                  {feeling && (
                    <motion.div key={feeling.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-7 w-full max-w-[640px] rounded-[24px] border border-white/12 bg-white/[0.05] p-5">
                      <p className={`${TYPE.label} text-white/60`}>For when you’re feeling {feeling.name.toLowerCase()}</p>
                      <ul className="mt-3 flex flex-col gap-2">
                        {feeling.passages.map(p => {
                          const ref = { book: p.book, chapter: p.chapter };
                          return (
                            <li key={`${p.book}${p.chapter}`}>
                              <button
                                type="button"
                                onClick={() => open(ref, { label: `For when you’re feeling ${feeling.name.toLowerCase()}`, title: refLabel(ref), about: p.line })}
                                className="group flex w-full items-start gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-white/[0.06]"
                              >
                                <BookOpen className="mt-1 size-4 shrink-0 text-white/60" />
                                <span className="min-w-0 flex-1">
                                  <span className={`block font-medium ${TYPE.bodyL}`}>{refLabel(ref)}</span>
                                  <span className={`block ${TYPE.small} text-white/70`}>{p.line}</span>
                                </span>
                                <ArrowRight className="mt-1.5 size-4 shrink-0 text-white/40 group-hover:text-white" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* ---------- The big questions ---------- */}
            {tab === 'questions' && (
              <div className="mx-auto grid max-w-[760px] gap-3 sm:grid-cols-2">
                {QUESTIONS.map(q => (
                  <button key={q} type="button" onClick={() => ask(q)} className="group flex items-center justify-between gap-3 rounded-[20px] border border-white/12 bg-white/[0.05] px-5 py-4 text-left transition-colors hover:border-white/35 hover:bg-white/[0.08]">
                    <span className={`font-playfair text-[20px] leading-snug`}>{q}</span>
                    <MessageCircle className="size-4 shrink-0 text-white/50 group-hover:text-white" />
                  </button>
                ))}
                <p className={`${TYPE.small} text-white/55 sm:col-span-2`}>Each opens a conversation with Sophia. Ask follow-up questions as you go.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DarkModeContext.Provider>
  );
}

/** A book: what it shows of God, and a good place to start */
function BookCard({ name, colour, onOpen, onClose }: { name: string; colour: string; onOpen: (book: string, chapter?: number) => void; onClose: () => void }) {
  const f = getBookFocus(name);
  const at = startChapter(name);
  return (
    <div className="mt-4 rounded-[22px] border p-5" style={{ borderColor: `${colour}66`, background: `${colour}18` }}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`${TYPE.label} text-white/60`}>{name}</p>
          {f && <h3 className={`${TYPE.title} mt-1`}>{f.title}</h3>}
        </div>
        <button type="button" onClick={onClose} className="rounded-full p-1.5 text-white/50 hover:bg-white/10 hover:text-white" aria-label="Close">
          <X className="size-4" />
        </button>
      </div>
      {f && <p className={`${TYPE.bodyL} mt-2 text-white/85`}>{f.reflection}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" onClick={() => onOpen(name)} className={`flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-medium text-[#111] hover:opacity-90 ${TYPE.body}`}>
          Start with {name === 'Psalms' ? 'Psalm' : name} {at} <ArrowRight className="size-4" />
        </button>
        {at !== 1 && (
          <button type="button" onClick={() => onOpen(name, 1)} className={`text-white/65 underline-offset-4 hover:text-white hover:underline ${TYPE.small}`}>
            or from chapter 1
          </button>
        )}
      </div>
    </div>
  );
}
