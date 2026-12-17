# TimeWalk — content review

The immersive era walk ("Step into this era") is built from open data plus hand-written content.
Hand-written content starts as a **draft** and stays hidden from users until it is reviewed
(preview it with `?drafts=1`, e.g. `/timewalk?drafts=1`; `?drafts=0` turns preview off).
To publish an item, set `reviewed: true` on it in the file listed.

Without reviewed journeys, an era's walk follows the events from the open TimeWalk data that have places.

## Journeys — `src/lib/timewalk/stage.ts` (`ROUTES`)

Check each stop's place, its label, and its verse.

- [ ] Abraham’s journey (`abraham`): Ur → Haran → Shechem → Bethel/Ai → Egypt → Bethel → Mamre → Gerar → Beersheba → Moriah → Machpelah.
  Caveat shown: Ur’s location (southern Tell el-Muqayyar vs a northern Ur); Moriah and the temple mount (2 Chronicles 3:1).
- [ ] Jacob’s journey (`jacob`): Beersheba → Bethel → Haran → Mahanaim → Peniel → Succoth → Shechem → Bethel → Ephrath → Hebron → Egypt.
  Caveat shown: the sites east of the Jordan are debated.
- [ ] Joseph sold into Egypt (`joseph`): Hebron → Shechem → Dothan → Egypt.

## Powers of the day — `src/lib/timewalk/stage.ts` (`POWERS`)

Coarse outlines, always labeled “approximate extent”. Shown only in preview until reviewed with the journeys.

- [ ] Middle Kingdom Egypt; city-states of Mesopotamia (the Patriarchs).

## Always live (open data, no review needed)

- Places and coordinates: OpenBible.info (CC BY), via `scripts/build-timewalk-stage.mjs` → `public/data/timewalk/stage-places.json`.
- Terrain: AWS Terrain Tiles (SRTM, GMTED, ETOPO1). Land, lakes, rivers: Natural Earth.
- Distances “on foot” are worked out from the places (straight line × 1.2, about 25 km a day) and labeled approximate.
