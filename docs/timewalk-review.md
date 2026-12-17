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
- [ ] After the flood (`after-flood`): Ararat → Shinar → Babel → Ur. Caveat: Ararat as a region; Eden unknown.
- [ ] Out of Egypt (`exodus`): Rameses → Succoth → Etham → the sea → Marah → Elim → Sin → Rephidim → Sinai → Kadesh → Nebo. Caveat: the route and Sinai are debated; yam suph.
- [ ] Joshua (`joshua`): Shittim → Gilgal → Jericho → Ai → Ebal → Gibeon → Hazor → Shiloh. Caveat: Jericho and Ai dates; Ai and Gilgal sites.
- [ ] The judges (`judges`): Tabor → Harod → Zorah → Gaza.
- [ ] David (`david`): Bethlehem → Elah → Engedi → Ziklag → Hebron → Jerusalem (+ Solomon’s temple).
- [ ] Elijah (`elijah`) and Jonah (`jonah`).
- [ ] Judah’s last kings and prophets (`judah-last`): Lachish → Siloam → Megiddo → Anathoth → the fall of Jerusalem.
- [ ] The road to Babylon (`to-babylon`) and the road home (`return`).
- [ ] The life of Jesus (`jesus`): Bethlehem → Egypt → Nazareth → the Jordan → Cana → Capernaum → the lake → Caesarea Philippi → Jericho → Bethany → Jerusalem → Gethsemane → Golgotha → the empty tomb → Emmaus. Caveat: debated sites.
- [ ] Paul (`damascus`, `first-journey`, `second-journey`, `to-rome`).
- [ ] The seven churches (`seven-churches`): Patmos → Ephesus → Smyrna → Pergamum → Thyatira → Sardis → Philadelphia → Laodicea.
- Each stop’s scene time (`scene: { time, why }`) quotes the verse it comes from.

## Powers of the day — `src/lib/timewalk/stage.ts` (`POWERS`)

Coarse outlines, always labeled “approximate extent”. Shown only in preview until reviewed with the journeys.

- [ ] Middle Kingdom Egypt; city-states of Mesopotamia; New Kingdom Egypt; the Philistine cities; Assyria; Babylon; Persia; the Ptolemaic and Seleucid kingdoms; Rome.

## Always live (open data, no review needed)

- Places and coordinates: OpenBible.info (CC BY), via `scripts/build-timewalk-stage.mjs` → `public/data/timewalk/stage-places.json`.
- Terrain: AWS Terrain Tiles (SRTM, GMTED, ETOPO1). Land, lakes, rivers: Natural Earth.
- Distances “on foot” are worked out from the places (straight line × 1.2, about 25 km a day) and labeled approximate.

## Voices from outside the Bible — `src/lib/timewalk/voices.ts` (`OUTSIDE_VOICES`)

Shown in the era walk, in “Be there” scenes whose passage they speak to, and on the Timeline tab.
Check each quotation against its translation, and that the note is fair to the artifact.

- [ ] Mari letters (Harran, Nahur) — patriarchs
- [ ] Merneptah Stele (Breasted 1906) — conquest and judges
- [ ] Tel Dan Stele (“the House of David”) · Mesha Stele · Black Obelisk — divided kingdom
- [ ] Siloam Inscription · Sennacherib’s Prism (Luckenbill 1924) · Ketef Hinnom amulets · Lachish Letters — Judah alone
- [ ] Babylonian Chronicle · Jehoiachin ration tablets — exile
- [ ] Cyrus Cylinder (Rogers 1912) — return
- [ ] Josephus on John the Baptist · Pilate Stone · Caiaphas ossuary · Tacitus (Church & Brodribb 1876) — Jesus
- [ ] Josephus on James · Gallio inscription · Pliny the Younger (1915) — the church

## “Be there” scenes

Sophia writes each scene’s setting once (shown live, labeled “A picture of the setting · by Sophia”, with a note that it imagines the setting and is not part of Scripture). The time of day for a scene comes from the journey stop (`scene: { time, why }`), and is part of the journey’s review above.

## Promises across time — `src/lib/timewalk/time.ts` (`PROMISE_SPANS`)

Arcs on the time scrubber between a promise and its fulfillment, with the years between. Check each pair, its approximate years, and the note.

- [ ] Genesis 12:3 → Galatians 3:8 · 2 Samuel 7:12–13 → Luke 1:32–33 · Psalm 22:18 → John 19:24 · Isaiah 7:14 → Matthew 1:22–23 · Micah 5:2 → Matthew 2:5–6 · Isaiah 53:5 → 1 Peter 2:24 (caveat on dating Isaiah 40–55) · Jeremiah 31:31 → Luke 22:20 · Zechariah 9:9 → Matthew 21:4–5

## The time scrubber (no review needed)

Ages and “alive now” use the lifespans in the open data (traditional dates). A scholarly year is matched to the traditional one through shared moments (`ANCHORS` in `time.ts`: Abraham’s call, the exodus, Saul, David, the division, the falls of Samaria and Jerusalem, the return, Jesus’ birth), so Moses is 80 at the exodus in either reckoning.

## At human scale — `src/lib/timewalk/scale.ts`

- [ ] Scale comparisons (`SCALE_FACTS`): Abram at 75 · the ark · the tabernacle courtyard · Goliath (with the shorter reading in some ancient copies) · Solomon’s temple · Nineveh · the road to Babylon · Nehemiah’s 52 days · a denarius · Bethany to Jerusalem · the Sea of Galilee · Jericho up to Jerusalem · Paul’s journeys (an estimate).
- [ ] A day in the life (`DAYS`): Jerusalem around AD 30 (before dawn → night, keyed to the hours the Bible names) · a fisherman’s day on the Sea of Galilee.

## Names in the original languages — `src/lib/timewalk/originals.ts` (`ORIGINAL_NAMES`)

Each name has the original letters (with vowel points), a transliteration, a plain sound-out (stressed syllable in capitals), its meaning and a verse. Check the spelling and pointing, the sound-out and the meaning. The speak button uses the device’s own Hebrew or Greek voice (Aramaic is read with the Hebrew voice), labeled as modern pronunciation, and is hidden when the device has no such voice.

- [ ] Abraham · Isaac · Israel · Moses · “I AM WHO I AM” · Joshua · David · Jerusalem · Elijah · Immanuel · Bethlehem · Yeshua · Golgotha · Abba · Christos · ekklēsia · Maranatha

## Hold it in 3D — `src/lib/timewalk/originals.ts` (`ARTIFACTS_3D`)

Only models whose Sketchfab licence allows commercial use, credited in the viewer. Check the description and verses; the licence was checked on the model page (December 2026).

- [ ] The prutah of Alexander Jannaeus (“Alexander Jannaeus prutah” by Mewbimin, CC BY 4.0) · Mark 12:42 · Luke 21:2. Note: the model is an untextured (white) reconstruction, not a photographic scan.
- Looked at and left out: the Camarina oil lamp (CC BY-NC), the MHC fish lamp (CC BY-NC-SA), a retopologised lamp derived from a non-commercial scan.
