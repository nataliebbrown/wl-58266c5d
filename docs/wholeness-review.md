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
