// ============ People you pray for ============
//
// "I urge, then, first of all, that petitions, prayers, intercessions, and thanksgivings be offered
// for everyone" (1 Timothy 2:1). A private list: who they are, what they're facing, prayers still
// being prayed and prayers answered (a record of God's faithfulness). One person a day comes up in
// the Pray practice. Kept on this device; names are never sent to Sophia.

export interface PrayerRequest {
  id: string;
  text: string;
  at: string;
  answeredAt?: string;
  /** How God answered, in their words */
  answer?: string;
  /** They followed up ("How did it go?") */
  followedUp?: boolean;
}

export interface Person {
  id: string;
  name: string;
  /** How they know them ("friend from work") */
  relation?: string;
  notes?: string;
  requests: PrayerRequest[];
  lastPrayed?: string;
  addedAt: string;
}

const KEY = 'wl-people';
export const PEOPLE_EVENT = 'people:changed';

function read(): Person[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function write(all: Person[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(PEOPLE_EVENT));
}
const edit = (id: string, f: (p: Person) => Person) => write(read().map(p => (p.id === id ? f(p) : p)));

export const getPeople = (): Person[] => read();
export const getPerson = (id: string) => read().find(p => p.id === id);

export function addPerson(name: string, relation?: string): Person {
  const p: Person = { id: crypto.randomUUID(), name: name.trim(), relation: relation?.trim() || undefined, requests: [], addedAt: new Date().toISOString() };
  write([...read(), p]);
  return p;
}
export const updatePerson = (id: string, patch: Partial<Pick<Person, 'name' | 'relation' | 'notes'>>) => edit(id, p => ({ ...p, ...patch }));
export const removePerson = (id: string) => write(read().filter(p => p.id !== id));

export function addRequest(id: string, text: string) {
  if (!text.trim()) return;
  edit(id, p => ({ ...p, requests: [{ id: crypto.randomUUID(), text: text.trim(), at: new Date().toISOString() }, ...p.requests] }));
}
export function answerRequest(id: string, requestId: string, answer?: string) {
  edit(id, p => ({ ...p, requests: p.requests.map(r => (r.id === requestId ? { ...r, answeredAt: new Date().toISOString(), answer: answer?.trim() || undefined } : r)) }));
}
export function reopenRequest(id: string, requestId: string) {
  edit(id, p => ({ ...p, requests: p.requests.map(r => (r.id === requestId ? { ...r, answeredAt: undefined, answer: undefined } : r)) }));
}
export const followedUp = (id: string, requestId: string) => edit(id, p => ({ ...p, requests: p.requests.map(r => (r.id === requestId ? { ...r, followedUp: true } : r)) }));
export const removeRequest = (id: string, requestId: string) => edit(id, p => ({ ...p, requests: p.requests.filter(r => r.id !== requestId) }));
export const prayedFor = (id: string, now = new Date()) => edit(id, p => ({ ...p, lastPrayed: now.toISOString() }));

/** Today's person: whoever they've prayed for least recently (the same all day) */
export function personForToday(now = new Date()): Person | null {
  const people = read();
  if (!people.length) return null;
  const today = now.toDateString();
  // Already prayed for someone today: keep them as today's person
  const prayedToday = people.find(p => p.lastPrayed && new Date(p.lastPrayed).toDateString() === today);
  if (prayedToday) return prayedToday;
  return [...people].sort((a, b) => (a.lastPrayed ?? '').localeCompare(b.lastPrayed ?? '') || a.addedAt.localeCompare(b.addedAt))[0];
}

/** Requests worth asking about: three days or more since they were added, not answered, not followed up */
export function followUps(now = new Date()): { person: Person; request: PrayerRequest }[] {
  const cutoff = now.getTime() - 3 * 86_400_000;
  return read().flatMap(person => person.requests.filter(r => !r.answeredAt && !r.followedUp && new Date(r.at).getTime() <= cutoff).map(request => ({ person, request })));
}
