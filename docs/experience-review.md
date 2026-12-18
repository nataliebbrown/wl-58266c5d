# Your experience (the 750 personas) — content review

The app adapts to the four onboarding answers through `src/lib/experience.ts`. Most of that is
arrangement (what's shown first, what's hidden, defaults). The hand-written words below start as
**drafts**, hidden until reviewed (preview them with `?drafts=1`). To publish one, set
`reviewed: true` on it in the file listed.

## The pause before Scripture, by season — `src/lib/prayerPause.ts` (`PAUSE_VARIANTS`)

**Approved 2026-12-17:** all three are live. (Before that, everyone saw the standard pause.) Quotations are the Berean Standard Bible (checked).

- [x] **Hard season** (`hard-days`): “Before you open the Word, rest a moment.” Psalm 34:18 · Matthew 11:28. A short prayer for tired days.
- [x] **Questions or doubts** (`doubt`): “Before you open the Word, bring your questions.” Mark 9:24 · Jeremiah 29:13 · James 1:5.
- [x] **Exploring faith** (`exploring`): “Before you read, a quiet moment.” Jeremiah 29:13 · Acts 17:27. Invites prayer without assuming belief (“God, if You are there…”).

## Live without review (references and the catalog's own Scripture)

- **Comfort passages for a hard season** — `src/lib/home/comfort.ts`: Psalm 34 · Matthew 11:25–30 · Psalm 46 · Psalm 62 · Psalm 23 · 2 Corinthians 1:3–7 · Psalm 147 · Isaiah 40:27–31. Titles are each passage's own words (BSB).
- **Honest questions for a season of doubt** — `src/lib/home/comfort.ts` (`QUESTIONS`): Psalm 13 · Matthew 11:2–6 · John 20:24–29 · Mark 9:17–27 · Psalm 42 · Psalm 73 · Habakkuk 1 · Job 38. Titles are each passage's own words (BSB, checked).
- **A minute to breathe / Try a Scripture meditation** — the meditation catalog's verses for grieving and weariness (already live in Meditate).
- **Journal templates for leaders** — `src/lib/journal/templates.ts`: headings for sermon notes and a pastoral conversation (no Scripture content).
- **Written by Sophia, labeled as hers** (shared once written): plain-word meanings in Behind the Text (`sophia-terms`), group questions (`sophia-group`), and Teach this outlines (`sophia-outline`), each grounded in her checked teaching.
