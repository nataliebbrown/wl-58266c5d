// ============ Page templates (for those who lead) ============
//
// Offered beside "New" for pastors and group leaders (src/lib/experience.ts): a page laid out for
// sermon notes, and one for a pastoral conversation. Plain markdown, edited like any page.

import { getGeneralJournalEntry, saveGeneralJournalEntry } from '@/lib/journalStorage';

export type TemplateId = 'sermon' | 'care';

export const TEMPLATES: Record<TemplateId, { label: string; hint: string; title: string; text: string }> = {
  sermon: {
    label: 'Sermon notes',
    hint: 'Passage, big idea, points, application',
    title: 'Sermon notes',
    text: ['## Passage', '', '## The big idea', '', '## Points', '1. ', '', '## What it shows about God', '', '## Application', '', '## To follow up', '- [ ] '].join('\n'),
  },
  care: {
    label: 'Pastoral conversation',
    hint: 'What they shared, Scripture, prayer, follow-up',
    title: 'Pastoral conversation',
    text: ['## Who and when', '', '## What they shared', '', '## What I heard underneath', '', '## Scripture that may help', '', '## How I’ll pray', ':::prayer', '', ':::', '', '## Follow up', '- [ ] '].join('\n'),
  },
};

/** A new page from a template; its id */
export function newFromTemplate(id: TemplateId): string {
  const t = TEMPLATES[id];
  const entryId = crypto.randomUUID();
  const now = new Date().toISOString();
  if (!getGeneralJournalEntry(entryId)) saveGeneralJournalEntry({ id: entryId, title: t.title, text: t.text, createdAt: now, updatedAt: now, format: 'md' });
  return entryId;
}
