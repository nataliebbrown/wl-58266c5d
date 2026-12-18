import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Search, Sparkles, Users } from 'lucide-react';
import type { BibleReference } from '@/lib/bibleApi';
import { getPeopleWeb } from '@/lib/patterns/data';
import { getEventsById, getPeopleById, getPerson, labelForRange, refFromRange, searchPeople, type PersonDetail, type PersonSummary, type TimelineEvent } from '@/lib/timewalk/data';
import { explainLink, savedLink, type PeopleLink } from '@/lib/patterns/peopleLinks';
import { connectionBetween } from '@/lib/patterns/people';
import { PersonCard } from '@/components/timewalk/PersonCard';

const SIZE = 420;
const C = SIZE / 2;
const MAX_NODES = 16;

/** A person in the centre, ringed by the people most often named in the same verses. */
export function PeopleWeb({ onOpen, initialId = 'david_994' }: { onOpen: (ref: BibleReference) => void; initialId?: string }) {
  const [web, setWeb] = useState<Record<string, [string, number][]> | null>(null);
  const [people, setPeople] = useState<Map<string, PersonSummary> | null>(null);
  const [center, setCenter] = useState(initialId);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PersonSummary[]>([]);
  const [profile, setProfile] = useState(false);
  // The person hovered in the ring (or the list): how they're connected to the centre
  const [hover, setHover] = useState<string | null>(null);
  const hideTimer = useRef<number>();
  const showLink = (id: string) => {
    window.clearTimeout(hideTimer.current);
    setHover(id);
  };
  const hideLink = () => {
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setHover(null), 60);
  };
  const [details, setDetails] = useState<Record<string, PersonDetail | null>>({});
  const [events, setEvents] = useState<Map<string, TimelineEvent> | null>(null);
  useEffect(() => {
    getEventsById().then(setEvents);
  }, []);

  useEffect(() => {
    getPeopleWeb().then(setWeb);
    getPeopleById().then(setPeople);
  }, []);

  useEffect(() => {
    if (!query.trim() || !web) return setResults([]);
    let cancelled = false;
    searchPeople(query, 60).then(r => !cancelled && setResults(r.filter(p => web[p.id]).slice(0, 8)));
    return () => {
      cancelled = true;
    };
  }, [query, web]);

  // Fall back to the best-connected person if the default id isn't present
  const centerId = web && !web[center] ? Object.keys(web).sort((a, b) => web[b].length - web[a].length)[0] : center;

  const nodes = useMemo(() => {
    const list = (web?.[centerId] ?? []).slice(0, MAX_NODES);
    const max = Math.max(1, ...list.map(l => l[1]));
    return list.map(([id, count], i) => {
      const angle = (i / list.length) * Math.PI * 2 - Math.PI / 2;
      const r = 150 - (count / max) * 40;
      return { id, count, x: C + Math.cos(angle) * r, y: C + Math.sin(angle) * r, w: count / max };
    });
  }, [web, centerId]);

  // Profiles for the centre and whoever is hovered (family ties and verses)
  useEffect(() => {
    for (const id of [centerId, hover]) {
      if (!id || id in details) continue;
      getPerson(id).then(d => setDetails(x => ({ ...x, [id]: d })));
    }
  }, [centerId, hover]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setHover(null), [centerId]);

  if (!web || !people) return <Loader2 className="w-5 h-5 animate-spin text-foreground/40" />;
  const shortName = (id: string) => people.get(id)?.name ?? id.replace(/_\d+$/, '');
  // Two people with the same name here (the Marys): use their fuller names, e.g. "Mary Magdalene"
  const here = [centerId, ...nodes.map(n => n.id)];
  const name = (id: string) => {
    const n = shortName(id);
    const clash = here.some(o => o !== id && shortName(o) === n);
    return clash && people.get(id)?.title ? people.get(id)!.title! : n;
  };
  const hovered = hover ? nodes.find(n => n.id === hover) : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,22rem)]">
      <div>
        <div className="relative mb-3 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/35" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Find a person…"
            className="w-full rounded-full border border-border/50 bg-transparent pl-9 pr-3 py-2 text-sm outline-none focus:border-foreground/40"
          />
          {results.length > 0 && (
            <ul className="absolute z-10 mt-1 w-full rounded-xl border border-border/40 bg-popover shadow-lg py-1">
              {results.map(p => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setCenter(p.id);
                      setQuery('');
                      setProfile(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-sm hover:bg-foreground/[0.05]"
                  >
                    {p.name} <span className="text-foreground/45 text-xs">{p.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="relative mx-auto w-full max-w-md">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full h-auto" role="img" aria-label={`People most often named with ${name(centerId)}`}>
          <g className="stroke-foreground">
            {nodes.map(n => (
              <line key={n.id} x1={C} y1={C} x2={n.x} y2={n.y} strokeWidth={0.6 + n.w * 2.4} strokeOpacity={hover === n.id ? 0.7 : 0.12 + n.w * 0.3} style={{ transition: 'stroke-opacity .2s' }} />
            ))}
          </g>
          {nodes.map(n => (
            <g
              key={n.id}
              onClick={() => { setCenter(n.id); setProfile(false); }}
              onMouseEnter={() => showLink(n.id)}
              onMouseLeave={hideLink}
              className="cursor-pointer group"
            >
              <circle cx={n.x} cy={n.y} r={16} fill="transparent" />
              <circle cx={n.x} cy={n.y} r={6 + n.w * 6} className={`fill-card group-hover:stroke-foreground ${hover === n.id ? 'stroke-foreground' : 'stroke-foreground/50'}`} strokeWidth={1.5} />
              <text x={n.x} y={n.y + (n.y > C ? 22 + n.w * 6 : -12 - n.w * 6)} textAnchor="middle" className="fill-foreground/75 text-[11px] font-sans group-hover:fill-foreground">
                {name(n.id)}
              </text>
            </g>
          ))}
          <g onClick={() => setProfile(p => !p)} className="cursor-pointer">
            <circle cx={C} cy={C} r={30} className="fill-foreground" />
            <text x={C} y={C + 4} textAnchor="middle" className="fill-background text-[12px] font-sans font-medium">
              {name(centerId).length > 9 ? `${name(centerId).slice(0, 8)}…` : name(centerId)}
            </text>
          </g>
        </svg>
        {hovered && people.get(centerId) && people.get(hovered.id) && (
          <LinkCard
            key={hovered.id}
            x={(hovered.x / SIZE) * 100}
            y={(hovered.y / SIZE) * 100}
            // Outward from the ring, so the card never covers the other people in it
            // (people near the top get it below them: there's no room above)
            side={Math.abs(hovered.x - C) > Math.abs(hovered.y - C) * 1.2 ? (hovered.x < C ? 'left' : 'right') : hovered.y < C && hovered.y > SIZE * 0.32 ? 'above' : 'below'}
            count={hovered.count}
            centerName={name(centerId)}
            otherName={name(hovered.id)}
            connection={connectionBetween(
              { id: centerId, summary: people.get(centerId)!, detail: details[centerId] ?? null },
              { id: hovered.id, summary: people.get(hovered.id)!, detail: details[hovered.id] ?? null },
              p => name(p.id)
            )}
            loading={!(centerId in details) || !(hovered.id in details)}
            centerId={centerId}
            otherId={hovered.id}
            people={people}
            details={details}
            events={events}
          />
        )}
        </div>
        <p className="text-xs text-foreground/45 text-center mt-1">
          Thicker lines mean they’re named together in more verses. Hover someone to see how they’re connected; tap them to move them to the centre, or tap the centre for their profile.
        </p>
      </div>

      <div>
        {profile ? (
          <PersonCard id={centerId} onSelectPerson={id => setCenter(id)} onGoTo={onOpen} onClose={() => setProfile(false)} />
        ) : (
          <div className="rounded-2xl border border-border/30 px-4 py-3.5">
            <p className="font-serif text-lg text-foreground/90">{name(centerId)}</p>
            <p className="text-xs text-foreground/50 mb-2">Most often named alongside</p>
            <ol className="space-y-1">
              {(web[centerId] ?? []).slice(0, 12).map(([id, count]) => (
                <li key={id} className="flex justify-between text-sm" onMouseEnter={() => showLink(id)} onMouseLeave={hideLink}>
                  <button type="button" onClick={() => setCenter(id)} onFocus={() => showLink(id)} onBlur={hideLink} className={`text-left hover:text-foreground hover:underline ${hover === id ? 'text-foreground' : 'text-foreground/75'}`}>
                    {name(id)}
                  </button>
                  <span className="text-foreground/40 tabular-nums">{count}</span>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => setProfile(true)} className="mt-3 text-xs text-foreground/55 hover:text-foreground">
              Open profile →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** How the hovered person is connected to the one in the centre: Sophia's explanation, the events they share, and the verses naming both */
function LinkCard({
  x,
  y,
  side,
  count,
  centerName,
  otherName,
  connection,
  loading,
  centerId,
  otherId,
  people,
  details,
  events,
}: {
  x: number;
  y: number;
  side: 'above' | 'below' | 'left' | 'right';
  count: number;
  centerName: string;
  otherName: string;
  connection: ReturnType<typeof connectionBetween>;
  loading: boolean;
  centerId: string;
  otherId: string;
  people: Map<string, PersonSummary>;
  details: Record<string, PersonDetail | null>;
  events: Map<string, TimelineEvent> | null;
}) {
  // The events they're both part of, in story order
  const shared = useMemo(() => {
    if (!events) return [];
    const ids = new Set([...(details[centerId]?.events ?? []), ...(details[otherId]?.events ?? [])]);
    const out: { title: string; ref: BibleReference | null; label: string; year: number | null }[] = [];
    for (const id of ids) {
      const e = events.get(id);
      if (!e || !e.people.includes(centerId) || !e.people.includes(otherId)) continue;
      out.push({ title: e.title, ref: e.refs[0] ? refFromRange(e.refs[0]) : null, label: e.refs[0] ? labelForRange(e.refs[0]) : '', year: e.year });
    }
    return out.sort((a, b) => (a.year ?? 0) - (b.year ?? 0));
  }, [events, details, centerId, otherId]);

  // Sophia's explanation: asked for once you've rested on someone for a moment (and kept after that)
  const [link, setLink] = useState<PeopleLink | null | undefined>(() => savedLink(centerId, otherId));
  /** Sophia couldn't be reached (or took too long): what we know is shown, and hovering again tries again */
  const [linkFailed, setLinkFailed] = useState(false);
  useEffect(() => {
    if (link || loading || !events) return;
    const t = window.setTimeout(() => {
      const who = (id: string) => ({ id, name: people.get(id)?.name ?? id, title: people.get(id)?.title || undefined, bio: details[id]?.bio });
      explainLink({ a: who(centerId), b: who(otherId), tie: connection.tie, verses: connection.shared.map(s => s.ref), events: shared.map(e => ({ title: e.title, refs: e.label ? [e.label] : [] })) }).then(l => setLink(l), () => (setLinkFailed(true), setLink(null)));
    }, 350);
    return () => window.clearTimeout(t);
  }, [loading, events]); // eslint-disable-line react-hooks/exhaustive-deps

  const pos: React.CSSProperties =
    side === 'above' || side === 'below'
      ? {
          // Leaning away from the middle, so it doesn't cover the people beside it
          ...(Math.abs(x - 50) < 4 ? { left: `${x}%`, transform: 'translateX(-50%)' } : x > 50 ? { left: `calc(${x}% - 24px)` } : { right: `calc(${100 - x}% - 24px)` }),
          ...(side === 'above' ? { bottom: `calc(${100 - y}% + 20px)` } : { top: `calc(${y}% + 20px)` }),
        }
      : // Beside it, growing away from the ring's middle (up from the top half, down from the bottom)
        {
          ...(side === 'left' ? { right: `calc(${100 - x}% + 20px)` } : { left: `calc(${x}% + 20px)` }),
          ...(y < 50 ? { bottom: `calc(${100 - y}% - 14px)` } : { top: `calc(${y}% - 14px)` }),
        };
  // Each reference kept on one line ("1 Samuel 17:57" never splits)
  const refs = (labels: string[]) => <p className="mt-1.5 text-[11px] leading-relaxed text-foreground/55">{labels.map(l => l.replace(/ /g, '\u00a0')).join(' · ')}</p>;

  return (
    <div
      role="tooltip"
      // A true tooltip: it never takes the pointer, so it can't block hovering the next person
      className="pointer-events-none absolute z-20 w-80 rounded-2xl border border-border/40 bg-popover/95 px-4 py-3.5 text-left font-sans shadow-xl backdrop-blur-sm animate-in fade-in duration-150"
      style={pos}
    >
      <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-foreground/45">
        <Users className="h-3 w-3" /> {centerName} and {otherName}
      </p>

      {/* How they're connected */}
      {link ? (
        <>
          <p className="mt-2 font-serif text-[16px] leading-snug text-foreground/90">{link.summary}</p>
          {link.refs.length > 0 && refs(link.refs.map(r => r.label))}
        </>
      ) : link === null ? (
        <>
          {connection.tie && <p className="mt-2 font-serif text-[16px] leading-snug text-foreground/90">{connection.tie}</p>}
          {linkFailed && <p className="mt-2 text-xs text-foreground/50">Sophia couldn’t explain this connection just now. Come back to {otherName} to try again.</p>}
        </>
      ) : (
        <div className="mt-2">
          <p className="flex items-center gap-1.5 text-xs text-foreground/50">
            <Sparkles className="h-3 w-3" /> Sophia is looking at how they’re connected…
          </p>
          <div className="mt-2 space-y-1.5">
            <div className="h-3 w-full animate-pulse rounded bg-foreground/[0.07]" />
            <div className="h-3 w-4/5 animate-pulse rounded bg-foreground/[0.07]" />
          </div>
        </div>
      )}

      {/* Where their stories meet */}
      {shared.length > 0 && (
        <div className="mt-3 border-t border-border/30 pt-2.5">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-foreground/45">Together in</p>
          <ul className="mt-1.5 space-y-1">
            {shared.slice(0, 4).map(e => (
              <li key={e.title} className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="text-foreground/80">{e.title}</span>
                {e.label && <span className="shrink-0 text-[11px] text-foreground/50">{e.label}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* The verses naming both */}
      <div className="mt-3 border-t border-border/30 pt-2.5">
        <p className="text-[11px] text-foreground/50">
          Named together in {count} verse{count === 1 ? '' : 's'}
          {connection.shared.length > 0 && connection.shared.length < count ? ', including' : ''}
        </p>
        {!loading && connection.shared.length > 0 && refs(connection.shared.slice(0, 4).map(v => v.label))}
      </div>
      <p className="mt-2.5 text-[11px] text-foreground/40">Tap {otherName} to see their connections</p>
    </div>
  );
}
