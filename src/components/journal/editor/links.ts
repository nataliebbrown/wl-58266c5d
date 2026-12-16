// Linking one journal entry to another ("[[" in the editor)
import { createContext, useContext } from 'react';

export interface JournalLinks {
  /** Entries that can be linked to */
  entries: { key: string; title: string }[];
  /** Open a linked entry */
  open: (key: string) => void;
}
export const JournalLinksContext = createContext<JournalLinks>({ entries: [], open: () => undefined });
export const useJournalLinks = () => useContext(JournalLinksContext);

export const LINK_PREFIX = '#journal/';
export const linkHref = (key: string) => `${LINK_PREFIX}${encodeURIComponent(key)}`;
export const keyFromHref = (href: string | null) => (href?.startsWith(LINK_PREFIX) ? decodeURIComponent(href.slice(LINK_PREFIX.length)) : null);
