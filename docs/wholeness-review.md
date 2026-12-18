# Living whole, Phase 1: writing to review

Everything below is new, hand-written text on the `wholeness` branch. It stays on the branch until you approve it. You can read it in the app at localhost:8081, or in the files listed here. Scripture quotations are the Berean Standard Bible, checked word for word.

## 1. The six areas (`src/lib/wholeness/areas.ts`)

For each area: its name, a one-line description, the onboarding answer, the verse it grows from, and a short prayer shown when it's the week's focus.

| Area | Verse | Prayer (opening words) |
|---|---|---|
| Your walk with God | Psalm 63:1 | "Father, I want to know You more this week…" |
| Mind | Romans 12:2 | "Lord, renew my mind this week…" |
| Heart | Psalm 62:8 | "God, You are my refuge…" |
| Body | 1 Corinthians 6:19–20 | "Creator God, You made this body…" |
| Money | Psalm 24:1 | "Father, everything I have is Yours…" |
| Relationships | John 13:34 | "Jesus, You loved me first…" |

## 2. The five practices (`src/lib/wholeness/practiceGuides.ts`)

Each one opens with a truth about God and ends with "What did this show you about God?", which can be added to Portraits of God.

1. **Evening wind-down** (body, about 8 minutes):
   - **Steps:** put the day down (30-second pause), where you saw God today, hand Him tomorrow (Matthew 6:34), breathe with Psalm 4:8 (60 seconds), then a night prayer.
   - **Night prayers:** seven, one for each day of the week. Six are new. Tuesday's is the traditional "Keep watch, dear Lord, with those who work, or watch, or weep this night…" (often attributed to Augustine, public domain), with the language modernised to "You".
2. **Whatever is true** (mind, about 4 minutes): one of the eight words of Philippians 4:8 each day, starting with how God is that first. The pairings are my choice, so please check they read well:
   - true: John 14:6;
   - honourable: Psalm 96:6;
   - right: Deuteronomy 32:4;
   - pure: Psalm 12:6;
   - lovely: Psalm 27:4;
   - admirable: Psalm 111:3;
   - excellent: Psalm 8:1;
   - praiseworthy: Psalm 145:3.
3. **Lament** (heart, when needed, about 10 minutes):
   - **Steps:** follows Psalm 13: turn to God, tell Him what's wrong, ask, choose to trust, and what is true of God even here.
   - **The last step** allows "not yet" and points to Psalm 88.
   - **The intro** includes: "If you are in danger or thinking about harming yourself, please contact emergency services or a crisis line now."
4. **A money moment with God** (money, weekly, about 5 minutes):
   - **Steps:** His provision (Philippians 4:19), your worries (Matthew 6:32–33), open hands (2 Corinthians 9:7), then God as provider.
   - **No amounts**, as you asked.
   - **The worry step** says: "If debts or bills feel unmanageable, free, trustworthy debt advice can help." I left it general because I don't know which countries you'll launch in.
5. **Relational examen** (relationships, weekly, about 8 minutes):
   - **Steps:** give thanks (Philippians 1:3), where you loved well, where you fell short (1 John 1:9), one step this week, then how God loves.

## 3. Onboarding (`src/components/onboarding/ChatOnboardingPanel.tsx`)

Two questions after the four existing ones:
- **Focus:** "As you grow in knowing Him, which part of your life would you most like God's help with right now?" The answers start with "Mostly my walk with God".
- **Check-in day:** "Once a week, I'll invite you to bring every part of your life before God. Which day suits you best?"

People who already use the app get the same two questions once, in a "Living whole" card on Home that opens with Luke 2:52.

## 4. The weekly check-in (`src/components/wholeness/WholenessCheckIn.tsx`)

1. **Intro:** Psalm 139:23 and "Two minutes to bring every part of your life before Him: your walk with Him first, then the rest. No scores, just honesty."
2. **The root:** "How is your walk with God this week?"
3. **The five areas:** "Before Him, how is each part of your life?" Each can be Flourishing, Okay or Needs care, and any can be skipped.
4. **Focus:** "Where would you most like God's help this week?" and an optional note.
5. **Close:** the area's prayer and verse, and one practice to add or begin.

## 5. Short copy elsewhere

- **Practices page:** "Ways to meet God in every part of your life. Each one starts with Him and leads back to Him." The section lines are "Where everything begins" and "Knowing Him, in every part of your life".
- **Home invitation:** "Your week with God" with a short line from Psalm 139.
- **Journal, Check-ins:** the Your wholeness empty state.
- **Sophia:** she's told the week's focus, the last weekly check-in (as words, never as scores), and the practices she can suggest.

---

# Phases 2 to 4: writing to review

All of it is in `src/lib/wholeness/content/`. Scripture is BSB, checked word for word against the live text, apart from the small, deliberate edits listed under 13.

## 6. Journeys (Practices → Journeys)

| Journey | Days | File |
|---|---|---|
| Stewardship: 30 days | 30, in five weeks: Everything is His · Enough · Open hands · Work, rest and wisdom · Treasure in heaven | `stewardship.ts` |
| Forgiveness and reconciliation | 7 days forgiving, then 3 days reconciling (only when safe) | `forgiveness.ts` |
| A meal given to God · A day of fasting · Setting something aside | 1 · 1 · 7 | `fasting.ts` |
| Boundaries that love (also in Learn, under Short paths) | 4 lecture-style lessons | `boundaries.ts` |

## 7. Positions taken, to check

**Stewardship**
- **No tithe percentage.** The Day 16 text says: "Many Christians give a regular portion first… what that looks like for you is something to settle with Him."
- **No prosperity teaching.** Wealth isn't a sign of God's favour (Day 3). 2 Corinthians 9:6 and 9:10–11 were left out as easily misread.
- **Saving is wisdom, not a lack of trust** (Day 20, Joseph).
- **Sabbath** is a weekly rhythm, with no view on Saturday or Sunday.
- **Debts are written down by name only** (Days 22–23). The text says free debt advice exists, without naming organisations.

**Fasting**
- **Health questions come first.** Before a food fast, it asks about pregnancy or nursing, diabetes or another condition, medication taken with food, an eating disorder, and being under 18. Any yes offers "Setting something aside" instead, without shame.
- **Food fasts last one day at most.** They say to drink water and to stop any time without guilt.
- **Isaiah 58:** what you save goes to someone in need.

**Forgiveness**
1. **Forgiving is an inner release that's always possible**, while reconciling needs repentance and safety. It notes that some Christians wait for repentance before speaking forgiveness (Luke 17:3).
2. **Matthew 18:35** isn't read as earning forgiveness.
3. **Forgiving is a decision, not a feeling**, and may need repeating.
4. **Handing justice to God** doesn't rule out reporting a crime or seeking protection.
5. **Reconciling may mean a more distant peace**, not going back to how things were.
6. **Safety before reconciling.** The reconciling part asks about abuse and danger first. Any yes replaces it with a clear statement that forgiveness never requires returning to harm, plus resources (no numbers).

**Boundaries**
1. **Galatians 6:** "burden" (6:2) is read differently from "load" (6:5). The lesson also mentions the final-judgment reading of 6:5.
2. **Mark 10:** the rich young man is read as Jesus respecting his freedom.
3. **Boundaries are gates, not walls.** Cutting someone off at the first difficulty is "rarely a boundary".
4. **Abuse is set apart.** A plain safety sentence in day 1 says these lessons aren't for abusive situations.

**Church guides**
- **The sacraments** are named as baptism and the Lord's Supper, noting that churches understand them differently.
- **A visit question** asks who the leaders are accountable to.
- **Romans 12:18** uses the BSB wording: "If it is possible on your part, live at peace with everyone."

## 8. Memory verses (`memoryVerses.ts`)

60 verses, 10 per area. Practice goes read → fill the gaps → first letters → from memory, with spaced review. Philippians 4:8, Psalm 127:2 and Romans 8:34 were left out because their BSB text contains an em dash.

## 9. Take a thought captive (`thoughts.ts`)

40 common thoughts, each with God's truth beside it and a verse.
- None is about self-harm.
- Anything that sounds like a crisis opens the existing crisis support instead.
- "I'm a burden" was left out as a known risk phrase, and "I don't fit in anywhere" used instead.

## 10. Prayer walks (`walks.ts`)

Four walks (creation, neighborhood, a burden, gratitude), each with 9 prompts and no fitness language.

## 11. Smaller practices (`smallPractices.ts`, `church.ts`, `neighbor.ts`)

- **Gratitude for the body:** nothing about appearance, and a hint for pain days.
- **Digital Sabbath:** it says honestly that the app can't block other apps.
- **Loving your neighbor:** replaces Serve and is now weekly. It shows 5 of 50 ideas each day, and the last "hard to love" idea says to love from a safe distance if they've harmed you.
- **Pray for them now:** adapted from Ephesians 1:17–19, with the name filled in. "{name}'s heart" reads a little awkwardly for names ending in s.
- **Church guides:** Finding a church, After a church visit, and After Sunday (saved as sermon notes through "Save to journal").
- **A money moment** gains an "Enough" step: contentment, from Hebrews 13:5 and Philippians 4:11.

## 12. Corrections to older text

The Pray practice and two Bible recommendations quoted Philippians 4:6 in non-BSB wording ("Do not be anxious about anything"). They now use the BSB: "Be anxious for nothing…".

## 13. Small text edits to Scripture
- **Speech marks:** Psalm titles, and closing speech marks where a verse ends mid-speech, were removed.
- **Endings:** Matthew 5:44 and James 1:19 end with a full stop.
- **Capitals:** Philippians 1:6 is capitalised.
- **Em dashes:** in the "Whatever is true" introduction, Philippians 4:8's two em dashes are shown as commas, because the app avoids em dashes. Tell me if you'd rather keep the BSB punctuation exactly.
