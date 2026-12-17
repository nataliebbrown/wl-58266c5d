// ============ Where to find a lesson's resources ============
//
// Books open an Amazon book search for the title and author; podcasts a Spotify search; videos a
// YouTube search; articles a Google Scholar search; websites their own address (checked by hand).
// A resource with its own `url` always uses that.

import type { Resource } from '@/types/curriculum';

/** Websites named in the curricula, by title */
const SITES: Record<string, string> = {
  'ATLA Religion Database': 'https://www.atla.com/',
  'Association of Professional Chaplains (APC)': 'https://www.apchaplains.org/',
  'BiblePlaces.com': 'https://www.bibleplaces.com/',
  'Church Law & Tax Report': 'https://www.churchlawandtax.com/',
  'Daily Dose of Greek (website)': 'https://dailydoseofgreek.com/',
  'Daily Dose of Hebrew (website)': 'https://dailydoseofhebrew.com/',
  'ECFA (Evangelical Council for Financial Accountability)': 'https://www.ecfa.org/',
  'Hebrew Vocabulary Audio (Memrise / Anki)': 'https://apps.ankiweb.net/',
  'Logos Bible Software': 'https://www.logos.com/',
  'The Bible Project: Old Testament Overview': 'https://bibleproject.com/',
  'The Bible Project: New Testament Overview': 'https://bibleproject.com/',
};

/** "Gordon J. Wenham (Word Biblical Commentary)" -> "Gordon J. Wenham"; "A and B" -> "A" */
const firstAuthor = (a?: string) => (a ?? '').replace(/\s*\(.*?\)\s*/g, ' ').split(/,| and /)[0].trim();
/** "The Land and the Book (podcast)" -> "The Land and the Book" */
const bare = (t: string) => t.replace(/\s*\((podcast|website)\)\s*$/i, '').trim();
const q = (s: string) => encodeURIComponent(s.replace(/\s+/g, ' ').trim());

export function resourceLink(r: Resource): { href: string; label: string } {
  const site = r.url ?? SITES[r.title];
  if (site) return { href: site, label: r.type === 'video' ? 'Watch' : 'Visit website' };
  const who = firstAuthor(r.author);
  switch (r.type) {
    case 'book':
      return { href: `https://www.amazon.com/s?k=${q(`${r.title} ${who}`)}&i=stripbooks`, label: 'Find on Amazon' };
    case 'podcast':
      return { href: `https://open.spotify.com/search/${q(bare(r.title))}/podcasts`, label: 'Listen on Spotify' };
    case 'video':
      return { href: `https://www.youtube.com/results?search_query=${q(`${r.title} ${who}`)}`, label: 'Find on YouTube' };
    case 'article':
      return { href: `https://scholar.google.com/scholar?q=${q(`"${r.title}" ${who}`)}`, label: 'Find the article' };
    default:
      return { href: `https://www.google.com/search?q=${q(`${bare(r.title)} ${who}`)}`, label: 'Find it online' };
  }
}
