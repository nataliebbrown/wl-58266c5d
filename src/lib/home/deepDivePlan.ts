// ============ 30 days of deep dives ============
//
// After a first discovery, every reader gets the same plan: thirty familiar,
// well-loved passages to read slowly, one a day. Each title names what the
// passage shows about God. The three welcome passages (Romans 8, Psalm 23,
// John 3) are left out, since every reader has just done one of them.
// DRAFT: listed for review in docs/patterns-review.md.

import type { CitedRef } from './discoveries';

const at = (label: string, book: string, chapter: number, verse?: number): CitedRef => ({ label, ref: verse ? { book, chapter, verse } : { book, chapter } });

export const DEEP_DIVE_PLAN: { id: string; title: string; days: { title: string; cite: CitedRef }[] } = {
  id: 'deep-dive-30',
  title: '30 days of deep dives',
  days: [
    { title: 'In the beginning, God', cite: at('Genesis 1:1–5', 'Genesis', 1, 1) },
    { title: 'I AM WHO I AM', cite: at('Exodus 3:1–15', 'Exodus', 3, 1) },
    { title: 'Compassionate and gracious', cite: at('Exodus 34:5–7', 'Exodus', 34, 5) },
    { title: 'The LORD is one', cite: at('Deuteronomy 6:4–9', 'Deuteronomy', 6, 4) },
    { title: 'Be strong and courageous', cite: at('Joshua 1:1–9', 'Joshua', 1, 1) },
    { title: 'Be still, and know', cite: at('Psalm 46', 'Psalms', 46) },
    { title: 'You have searched me', cite: at('Psalm 139:1–18', 'Psalms', 139, 1) },
    { title: 'Create in me a clean heart', cite: at('Psalm 51:1–12', 'Psalms', 51, 1) },
    { title: 'Trust in the LORD', cite: at('Proverbs 3:1–8', 'Proverbs', 3, 1) },
    { title: 'They will renew their strength', cite: at('Isaiah 40:27–31', 'Isaiah', 40, 27) },
    { title: 'Pierced for our transgressions', cite: at('Isaiah 53:1–6', 'Isaiah', 53, 1) },
    { title: 'Plans for your welfare', cite: at('Jeremiah 29:4–14', 'Jeremiah', 29, 4) },
    { title: 'New every morning', cite: at('Lamentations 3:19–26', 'Lamentations', 3, 19) },
    { title: 'What the LORD requires', cite: at('Micah 6:6–8', 'Micah', 6, 6) },
    { title: 'Blessed are', cite: at('Matthew 5:1–12', 'Matthew', 5, 1) },
    { title: 'Seek first His kingdom', cite: at('Matthew 6:25–34', 'Matthew', 6, 25) },
    { title: 'Come to Me', cite: at('Matthew 11:25–30', 'Matthew', 11, 25) },
    { title: 'All authority', cite: at('Matthew 28:16–20', 'Matthew', 28, 16) },
    { title: 'The father who ran', cite: at('Luke 15:11–32', 'Luke', 15, 11) },
    { title: 'The Word became flesh', cite: at('John 1:1–18', 'John', 1, 1) },
    { title: 'The way, the truth, and the life', cite: at('John 14:1–14', 'John', 14, 1) },
    { title: 'A living sacrifice', cite: at('Romans 12:1–2', 'Romans', 12, 1) },
    { title: 'Love is patient', cite: at('1 Corinthians 13', '1 Corinthians', 13) },
    { title: 'A new creation', cite: at('2 Corinthians 5:14–21', '2 Corinthians', 5, 14) },
    { title: 'Christ lives in me', cite: at('Galatians 2:19–21', 'Galatians', 2, 19) },
    { title: 'By grace, through faith', cite: at('Ephesians 2:1–10', 'Ephesians', 2, 1) },
    { title: 'Through Him who gives me strength', cite: at('Philippians 4:4–13', 'Philippians', 4, 4) },
    { title: 'Faith is the assurance', cite: at('Hebrews 11:1–6', 'Hebrews', 11, 1) },
    { title: 'God is love', cite: at('1 John 4:7–19', '1 John', 4, 7) },
    { title: 'All things new', cite: at('Revelation 21:1–7', 'Revelation', 21, 1) },
  ],
};
