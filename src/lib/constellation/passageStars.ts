// ============ Which stars each passage lights ============
//
// For every section of the Bible (the same sections, in the same order, as the
// Home passage titles in passageFocus.ts), the two to four stars that best say
// what God reveals of Himself there, most fitting first. Reading, studying or
// highlighting a passage adds light to these stars.

import { PASSAGE_FOCUS } from '@/lib/home/passageFocus';

export const SECTION_STARS: Record<string, string[][]> = {
  // ---- Law ----
  Genesis: [
    ['creator', 'elohim', 'speaks', 'good'], // 1–2
    ['seeks', 'sees', 'merciful', 'promise'], // 3
    ['hears', 'just', 'sees'], // 4–5
    ['remembers', 'judge', 'promise', 'merciful'], // 6–9
    ['sovereign', 'lifts-the-humble', 'el-elyon'], // 10–11
    ['calls', 'blesses', 'promise', 'el-elyon'], // 12–14
    ['promise', 'el-shaddai', 'el-roi', 'faithful'], // 15–17
    ['powerful', 'just', 'judge', 'hears'], // 18–20
    ['jireh', 'provider', 'faithful', 'el-olam'], // 21–22
    ['guide', 'faithful', 'answers'], // 23–25
    ['present', 'promise', 'blesses', 'carries'], // 26–28
    ['sees', 'hears', 'el-roi', 'remembers'], // 29–31
    ['blesses', 'merciful', 'reconciles'], // 32–36
    ['present', 'sovereign', 'keeper'], // 37–39
    ['lifts-the-humble', 'wise', 'sovereign'], // 40–41
    ['reconciles', 'restorer', 'works-for-good'], // 42–45
    ['works-for-good', 'sovereign', 'promise', 'blesses'], // 46–50
  ],
  Exodus: [
    ['hears', 'sees', 'remembers', 'compassionate'], // 1–2
    ['i-am', 'yahweh', 'hears', 'calls'], // 3–4
    ['deliverer', 'yahweh', 'powerful'], // 5–7
    ['sovereign', 'powerful', 'judge'], // 8–11
    ['lamb', 'deliverer', 'ransom', 'remembers'], // 12–13
    ['makes-a-way', 'deliverer', 'warrior', 'rapha'], // 14–15
    ['provider', 'bread', 'living-water', 'nissi'], // 16–18
    ['speaks', 'holy', 'consuming-fire', 'one'], // 19–20
    ['promise', 'just', 'defender'], // 21–24
    ['shammah', 'present', 'holy', 'beautiful'], // 25–31
    ['patient', 'merciful', 'compassionate', 'jealous'], // 32–34
    ['glorious', 'present', 'shammah'], // 35–40
  ],
  Leviticus: [
    ['makes-a-way', 'holy', 'forgiving'], // 1–7
    ['holy', 'consuming-fire', 'mekoddishkem'], // 8–10
    ['holy', 'healer', 'mekoddishkem'], // 11–15
    ['forgiving', 'high-priest', 'ransom', 'merciful'], // 16
    ['mekoddishkem', 'holy', 'righteous'], // 17–20
    ['mekoddishkem', 'holy', 'high-priest'], // 21–24
    ['restorer', 'defender', 'rest', 'redeemer'], // 25–27
  ],
  Numbers: [
    ['remembers', 'all-knowing', 'sovereign'], // 1–4
    ['blesses', 'keeper', 'shalom'], // 5–6
    ['guide', 'present', 'light'], // 7–10
    ['provider', 'defender', 'patient'], // 11–12
    ['faithful', 'promise', 'just'], // 13–14
    ['holy', 'high-priest', 'sovereign'], // 15–19
    ['rapha', 'healer', 'life', 'provider'], // 20–21
    ['blesses', 'sovereign', 'speaks'], // 22–24
    ['faithful', 'jealous', 'guide'], // 25–30
    ['provider', 'just', 'promise'], // 31–36
  ],
  Deuteronomy: [
    ['carries', 'father', 'faithful', 'guide'], // 1–4
    ['one', 'loving', 'jealous', 'speaks'], // 5–7
    ['provider', 'disciplines', 'good'], // 8–11
    ['holy', 'present', 'joy'], // 12–16
    ['just', 'righteous', 'king'], // 17–20
    ['defender', 'fatherless', 'compassionate', 'just'], // 21–26
    ['life', 'blesses', 'just'], // 27–30
    ['present', 'rock', 'faithful', 'el-olam'], // 31–34
  ],
  Joshua: [
    ['present', 'strength', 'faithful'], // 1–2
    ['makes-a-way', 'powerful', 'present'], // 3–5
    ['warrior', 'powerful', 'sabaoth'], // 6–8
    ['warrior', 'sovereign', 'powerful'], // 9–12
    ['provider', 'faithful', 'promise'], // 13–21
    ['faithful', 'promise', 'jealous'], // 22–24
  ],
  Judges: [
    ['deliverer', 'merciful', 'patient'], // 1–2
    ['answers', 'hears', 'deliverer'], // 3–5
    ['chooses-the-weak', 'shalom', 'warrior', 'calls'], // 6–8
    ['compassionate', 'merciful', 'just'], // 9–12
    ['strength', 'merciful', 'calls'], // 13–16
    ['king', 'patient', 'just'], // 17–21
  ],
  Ruth: [
    ['refuge', 'provider', 'welcomes', 'kind'], // 1–2
    ['redeemer', 'works-for-good', 'kind'], // 3–4
  ],
  '1 Samuel': [
    ['hears', 'answers', 'lifts-the-humble', 'remembers'], // 1–3
    ['holy', 'glorious', 'powerful'], // 4–7
    ['king', 'patient', 'sovereign'], // 8–12
    ['holy', 'just', 'sovereign'], // 13–15
    ['sees', 'all-knowing', 'chooses-the-weak', 'sabaoth'], // 16–17
    ['keeper', 'shield', 'faithful'], // 18–24
    ['just', 'guide', 'defender'], // 25–31
  ],
  '2 Samuel': [
    ['faithful', 'king', 'sovereign'], // 1–5
    ['promise', 'king', 'holy', 'joy'], // 6–7
    ['kind', 'compassionate', 'fatherless'], // 8–10
    ['forgiving', 'just', 'sees'], // 11–12
    ['present', 'sustainer', 'hidden'], // 13–18
    ['rock', 'fortress', 'deliverer', 'shield'], // 19–24
  ],
  '1 Kings': [
    ['wise', 'generous', 'answers'], // 1–4
    ['glorious', 'everywhere', 'hears', 'shammah'], // 5–8
    ['jealous', 'faithful', 'just'], // 9–11
    ['faithful', 'promise', 'light'], // 12–16
    ['answers', 'provider', 'consuming-fire', 'one'], // 17–18
    ['gentle', 'speaks', 'sustainer', 'rest'], // 19
    ['true', 'speaks', 'just'], // 20–22
  ],
  '2 Kings': [
    ['powerful', 'sovereign', 'glorious'], // 1–2
    ['healer', 'provider', 'compassionate'], // 3–5
    ['sabaoth', 'shield', 'warrior'], // 6–8
    ['just', 'faithful', 'keeper'], // 9–12
    ['patient', 'speaks', 'just'], // 13–17
    ['answers', 'hears', 'healer', 'deliverer'], // 18–20
    ['speaks', 'true', 'merciful'], // 21–23
    ['faithful', 'promise', 'just'], // 24–25
  ],
  '1 Chronicles': [
    ['remembers', 'sovereign', 'faithful'], // 1–9
    ['sovereign', 'king', 'just'], // 10–12
    ['loving', 'faithful', 'joy', 'holy'], // 13–16
    ['promise', 'king', 'blesses'], // 17
    ['rest', 'warrior', 'provider'], // 18–22
    ['holy', 'worthy', 'glorious'], // 23–27
    ['sovereign', 'majestic', 'generous', 'king'], // 28–29
  ],
  '2 Chronicles': [
    ['wise', 'generous', 'answers'], // 1–4
    ['hears', 'healer', 'forgiving', 'glorious'], // 5–7
    ['wise', 'glorious', 'blesses'], // 8–9
    ['strength', 'trustworthy', 'deliverer'], // 10–16
    ['warrior', 'deliverer', 'answers'], // 17–20
    ['patient', 'speaks', 'merciful'], // 21–28
    ['gracious', 'merciful', 'restorer'], // 29–32
    ['hears', 'forgiving', 'restorer'], // 33
    ['sovereign', 'faithful', 'restorer'], // 34–36
  ],
  Ezra: [
    ['restorer', 'sovereign', 'faithful'], // 1–2
    ['restorer', 'joy', 'faithful'], // 3–6
    ['guide', 'keeper', 'generous'], // 7–8
    ['merciful', 'holy', 'gracious'], // 9–10
  ],
  Nehemiah: [
    ['answers', 'hears', 'el-elyon'], // 1–2
    ['warrior', 'strength', 'keeper'], // 3–6
    ['faithful', 'merciful', 'gracious', 'speaks'], // 7–9
    ['remembers', 'holy', 'joy'], // 10–13
  ],
  Esther: [
    ['hidden', 'sovereign', 'guide'], // 1–2
    ['hidden', 'sovereign', 'works-for-good'], // 3–5
    ['lifts-the-humble', 'just', 'sovereign'], // 6–7
    ['turns-mourning', 'deliverer', 'joy'], // 8–10
  ],
  // ---- Wisdom ----
  Job: [
    ['sovereign', 'faithful', 'just'], // 1–2
    ['hidden', 'sees', 'hears'], // 3–14
    ['redeemer', 'hope', 'raises'], // 15–21
    ['wise', 'hidden', 'all-knowing'], // 22–31
    ['speaks', 'disciplines', 'just'], // 32–37
    ['creator', 'powerful', 'answers', 'majestic'], // 38–41
    ['restorer', 'merciful', 'beauty-from-ashes'], // 42
  ],
  Psalms: [
    ['king', 'messiah', 'son-of-god', 'sovereign'], // 1–2
    ['shield', 'answers', 'peace', 'keeper'], // 3–7
    ['adonai', 'majestic', 'creator', 'lifts-the-humble'], // 8–10
    ['refuge', 'righteous', 'keeper', 'joy'], // 11–17
    ['glorious', 'rock', 'speaks', 'fortress'], // 18–21
    ['raah', 'shepherd', 'provider', 'present'], // 22–24
    ['light', 'savior', 'guide', 'beautiful'], // 25–31
    ['forgiving', 'hiding-place', 'deliverer', 'good'], // 32–34
    ['loving', 'defender', 'sustainer', 'waits'], // 35–41
    ['refuge', 'strength', 'fortress', 'present'], // 42–49
    ['forgiving', 'restorer', 'merciful', 'makes-new'], // 50–55
    ['living-water', 'refuge', 'joy', 'trustworthy'], // 56–64
    ['provider', 'blesses', 'fatherless', 'king'], // 65–72
    ['good', 'present', 'sustainer', 'guide'], // 73–78
    ['faithful', 'promise', 'restorer', 'loving'], // 79–89
    ['el-olam', 'eternal', 'refuge', 'el-elyon'], // 90–92
    ['king', 'majestic', 'worthy', 'joy'], // 93–100
    ['compassionate', 'remembers', 'forgiving', 'healer'], // 101–106
    ['loving', 'deliverer', 'lifts-the-humble'], // 107–113
    ['loving', 'cornerstone', 'hears', 'joy'], // 114–118
    ['speaks', 'light', 'true', 'guide'], // 119
    ['keeper', 'shield', 'rest', 'joy'], // 120–134
    ['all-knowing', 'everywhere', 'creator', 'sees'], // 135–139
    ['present', 'hears', 'compassionate', 'king'], // 140–145
    ['worthy', 'creator', 'defender', 'joy'], // 146–150
  ],
  Proverbs: [
    ['wise', 'guide', 'disciplines'], // 1–4
    ['sees', 'all-knowing', 'wise'], // 5–7
    ['wise', 'creator', 'firstborn'], // 8–9
    ['all-knowing', 'just', 'righteous'], // 10–15
    ['guide', 'sovereign', 'fortress'], // 16–22
    ['defender', 'just', 'fatherless'], // 23–29
    ['true', 'shield', 'trustworthy'], // 30–31
  ],
  Ecclesiastes: [
    ['generous', 'eternal', 'hidden'], // 1–2
    ['beautiful', 'eternal', 'sovereign'], // 3–4
    ['holy', 'majestic', 'sovereign'], // 5–8
    ['sovereign', 'keeper', 'good'], // 9–10
    ['judge', 'creator', 'all-knowing'], // 11–12
  ],
  'Song of Solomon': [
    ['loving', 'creator', 'delights'], // 1–2
    ['seeks', 'loving', 'bridegroom'], // 3–5
    ['loving', 'jealous', 'bridegroom'], // 6–8
  ],
  // ---- Prophets ----
  Isaiah: [
    ['merciful', 'forgiving', 'just'], // 1–5
    ['holy', 'king', 'glorious', 'sends'], // 6
    ['immanuel', 'prince-of-peace', 'wonderful-counselor', 'mighty-god'], // 7–12
    ['sovereign', 'king', 'judge'], // 13–23
    ['wipes-tears', 'overcomes', 'trustworthy', 'peace'], // 24–27
    ['cornerstone', 'waits', 'gracious', 'makes-a-way'], // 28–35
    ['deliverer', 'answers', 'warrior'], // 36–39
    ['comforter', 'strength', 'shepherd', 'el-olam'], // 40
    ['present', 'calls', 'redeemer', 'makes-a-way'], // 41–45
    ['carries', 'potter', 'one', 'sovereign'], // 46–48
    ['remembers', 'compassionate', 'comforter'], // 49–52
    ['servant', 'lamb', 'ransom', 'healer'], // 53
    ['generous', 'wise', 'loving'], // 54–55
    ['savior', 'tsidkenu', 'powerful'], // 56–59
    ['light', 'glorious', 'beauty-from-ashes', 'restorer'], // 60–62
    ['makes-new', 'potter', 'father', 'joy'], // 63–66
  ],
  Jeremiah: [
    ['all-knowing', 'calls', 'creator', 'sends'], // 1
    ['living-water', 'patient', 'jealous'], // 2–6
    ['true', 'just', 'holy'], // 7–10
    ['weeps', 'compassionate', 'just'], // 11–15
    ['potter', 'sovereign', 'refuge'], // 16–20
    ['tsidkenu', 'king', 'shepherd', 'promise'], // 21–25
    ['hope', 'guide', 'answers', 'good'], // 26–29
    ['promise', 'restorer', 'forgiving', 'answers'], // 30–33
    ['true', 'speaks', 'faithful'], // 34–39
    ['guide', 'keeper', 'just'], // 40–45
    ['judge', 'sovereign', 'just'], // 46–52
  ],
  Lamentations: [
    ['sees', 'weeps', 'just'], // 1–2
    ['faithful', 'merciful', 'hope', 'makes-new'], // 3
    ['king', 'eternal', 'restorer'], // 4–5
  ],
  Ezekiel: [
    ['glorious', 'everywhere', 'calls'], // 1–3
    ['holy', 'glorious', 'just'], // 4–11
    ['merciful', 'life', 'patient'], // 12–24
    ['judge', 'lifts-the-humble', 'sovereign'], // 25–32
    ['shepherd', 'seeks', 'raah', 'healer'], // 33–34
    ['breath', 'makes-new', 'raises', 'restorer'], // 35–37
    ['sovereign', 'glorious', 'warrior'], // 38–39
    ['shammah', 'life', 'holy', 'present'], // 40–48
  ],
  Daniel: [
    ['wise', 'all-knowing', 'sovereign'], // 1–2
    ['present', 'deliverer', 'keeper'], // 3
    ['el-elyon', 'sovereign', 'lifts-the-humble'], // 4–5
    ['deliverer', 'faithful', 'keeper'], // 6
    ['ancient-of-days', 'son-of-man', 'king'], // 7–8
    ['promise', 'merciful', 'hears', 'forgiving'], // 9
    ['sovereign', 'raises', 'eternal'], // 10–12
  ],
  Hosea: [
    ['loving', 'faithful', 'redeemer', 'bridegroom'], // 1–3
    ['merciful', 'just', 'true'], // 4–10
    ['healer', 'father', 'compassionate', 'loving'], // 11–14
  ],
  Joel: [
    ['restorer', 'fire', 'gracious'], // 1–2
    ['refuge', 'judge', 'present'], // 3
  ],
  Amos: [
    ['judge', 'just', 'sovereign'], // 1–2
    ['just', 'righteous', 'defender'], // 3–6
    ['restorer', 'promise', 'merciful'], // 7–9
  ],
  Obadiah: [
    ['lifts-the-humble', 'just', 'judge'], // 1
  ],
  Jonah: [
    ['seeks', 'sovereign', 'hears'], // 1–2
    ['patient', 'compassionate', 'merciful', 'sends'], // 3–4
  ],
  Micah: [
    ['judge', 'just', 'holy'], // 1–3
    ['shepherd', 'king', 'peace'], // 4–5
    ['merciful', 'forgiving', 'kind', 'delights'], // 6–7
  ],
  Nahum: [
    ['good', 'fortress', 'just', 'jealous'], // 1–3
  ],
  Habakkuk: [
    ['answers', 'just', 'trustworthy', 'hidden'], // 1–2
    ['strength', 'joy', 'faithful'], // 3
  ],
  Zephaniah: [
    ['judge', 'just', 'holy'], // 1–2
    ['delights', 'warrior', 'joy', 'present'], // 3
  ],
  Haggai: [
    ['present', 'glorious', 'blesses'], // 1–2
  ],
  Zechariah: [
    ['restorer', 'present', 'jealous'], // 1–6
    ['just', 'compassionate', 'merciful'], // 7–8
    ['humble', 'king', 'messiah'], // 9–11
    ['forgiving', 'living-water', 'king'], // 12–14
  ],
  Malachi: [
    ['loving', 'faithful', 'unchanging'], // 1–2
    ['unchanging', 'sends', 'righteous', 'healer'], // 3–4
  ],
  // ---- Gospels ----
  Matthew: [
    ['immanuel', 'messiah', 'promise', 'faithful'], // 1–2
    ['son-of-god', 'triune', 'delights'], // 3–4
    ['blesses', 'teacher', 'lifts-the-humble', 'father'], // 5–7
    ['healer', 'physician', 'compassionate'], // 8–9
    ['rest', 'gentle', 'humble', 'sends'], // 10–12
    ['king', 'teacher', 'sovereign'], // 13
    ['son-of-god', 'messiah', 'glorious', 'provider'], // 14–17
    ['seeks', 'forgiving', 'shepherd'], // 18–20
    ['king', 'humble', 'messiah'], // 21–23
    ['returns', 'king-of-kings', 'judge'], // 24–25
    ['lamb', 'ransom', 'servant'], // 26–27
    ['raises', 'triune', 'sends', 'present'], // 28
  ],
  Mark: [
    ['king', 'calls', 'messiah'], // 1
    ['forgiving', 'calls', 'physician', 'friend'], // 2–3
    ['powerful', 'peace', 'sovereign'], // 4–5
    ['provider', 'compassionate', 'bread'], // 6–8
    ['servant', 'son-of-man', 'ransom', 'humble'], // 9–10
    ['king', 'messiah', 'cornerstone'], // 11–13
    ['lamb', 'ransom', 'servant', 'savior'], // 14–15
    ['raises', 'overcomes', 'resurrection'], // 16
  ],
  Luke: [
    ['faithful', 'promise', 'lifts-the-humble', 'savior'], // 1–2
    ['messiah', 'triune', 'defender'], // 3–4
    ['calls', 'physician', 'friend'], // 5–6
    ['forgiving', 'gracious', 'compassionate', 'raises'], // 7–8
    ['sends', 'merciful', 'compassionate'], // 9–10
    ['generous', 'father', 'answers', 'good'], // 11–13
    ['welcomes', 'father', 'seeks', 'joy'], // 14–15
    ['hears', 'lifts-the-humble', 'justifies'], // 16–18
    ['seeks', 'savior', 'friend'], // 19
    ['life', 'el-olam', 'judge'], // 20–21
    ['lamb', 'servant', 'forgiving', 'bread'], // 22–23
    ['raises', 'speaks', 'present', 'teacher'], // 24
  ],
  John: [
    ['word', 'light-of-world', 'lamb', 'creator'], // 1
    ['loving', 'savior', 'life', 'son-of-god'], // 2–3
    ['living-water', 'seeks', 'welcomes', 'savior'], // 4
    ['bread', 'life', 'provider', 'raises'], // 5–6
    ['light-of-world', 'i-am', 'forgiving', 'living-water'], // 7–8
    ['shepherd', 'door', 'healer', 'ransom'], // 9–10
    ['resurrection', 'weeps', 'raises', 'life'], // 11–12
    ['servant', 'humble', 'way', 'loving'], // 13–14
    ['vine', 'helper', 'gardener', 'friend'], // 15–17
    ['king', 'lamb', 'ransom', 'true'], // 18–19
    ['raises', 'restorer', 'sends', 'peace'], // 20–21
  ],
  // ---- Church ----
  Acts: [
    ['fire', 'helper', 'breath', 'returns'], // 1–2
    ['healer', 'savior', 'powerful'], // 3–5
    ['everywhere', 'glorious', 'son-of-man'], // 6–7
    ['seeks', 'calls', 'merciful'], // 8–9
    ['welcomes', 'just', 'one'], // 10–12
    ['door', 'welcomes', 'gracious'], // 13–15
    ['creator', 'everywhere', 'life'], // 16–18
    ['speaks', 'powerful', 'spirit-of-truth'], // 19–20
    ['present', 'keeper', 'strength'], // 21–26
    ['sovereign', 'keeper', 'king'], // 27–28
  ],
  Romans: [
    ['righteous', 'just', 'judge'], // 1–3
    ['justifies', 'promise', 'reconciles', 'hope'], // 4–5
    ['deliverer', 'life', 'overcomes'], // 6–7
    ['works-for-good', 'adoption', 'intercedes', 'abba'], // 8
    ['merciful', 'sovereign', 'wise'], // 9–11
    ['makes-new', 'gives-gifts', 'loving'], // 12–13
    ['welcomes', 'hope', 'peace', 'joy'], // 14–16
  ],
  '1 Corinthians': [
    ['chooses-the-weak', 'wise', 'cornerstone'], // 1–4
    ['ransom', 'holy', 'redeemer'], // 5–7
    ['one', 'creator', 'sovereign'], // 8–11
    ['gives-gifts', 'helper', 'triune', 'loving'], // 12–14
    ['overcomes', 'raises', 'resurrection'], // 15–16
  ],
  '2 Corinthians': [
    ['comforter', 'faithful', 'seal'], // 1–2
    ['makes-new', 'reconciles', 'glorious', 'light'], // 3–5
    ['comforter', 'present', 'restorer'], // 6–7
    ['generous', 'provider', 'joy'], // 8–9
    ['gracious', 'strength', 'chooses-the-weak'], // 10–13
  ],
  Galatians: [
    ['calls', 'gracious', 'son-of-god'], // 1–2
    ['adopts', 'abba', 'promise', 'adoption'], // 3–4
    ['deliverer', 'bears-fruit', 'helper'], // 5–6
  ],
  Ephesians: [
    ['adopts', 'seal', 'loving', 'sovereign'], // 1
    ['merciful', 'gracious', 'reconciles', 'life'], // 2–3
    ['one', 'gives-gifts', 'equips', 'light'], // 4–6
  ],
  Philippians: [
    ['faithful', 'keeper', 'joy'], // 1
    ['humble', 'servant', 'worthy', 'king'], // 2
    ['peace', 'provider', 'strength', 'joy'], // 3–4
  ],
  Colossians: [
    ['firstborn', 'creator', 'reconciles', 'forgiving'], // 1–2
    ['keeper', 'life', 'returns'], // 3–4
  ],
  '1 Thessalonians': [
    ['calls', 'loving', 'faithful'], // 1–3
    ['returns', 'raises', 'hope', 'comforter'], // 4–5
  ],
  '2 Thessalonians': [
    ['faithful', 'keeper', 'just', 'returns'], // 1–3
  ],
  '1 Timothy': [
    ['savior', 'mediator', 'ransom', 'patient'], // 1–3
    ['provider', 'generous', 'king', 'eternal'], // 4–6
  ],
  '2 Timothy': [
    ['faithful', 'strength', 'unchanging'], // 1–2
    ['speaks', 'breath', 'equips', 'true'], // 3–4
  ],
  Titus: [
    ['gracious', 'savior', 'kind', 'makes-new'], // 1–3
  ],
  Philemon: [
    ['reconciles', 'welcomes', 'loving'], // 1
  ],
  Hebrews: [
    ['speaks', 'son-of-god', 'firstborn', 'glorious'], // 1–2
    ['rest', 'speaks', 'faithful'], // 3–4
    ['high-priest', 'mediator', 'eternal', 'compassionate'], // 5–7
    ['promise', 'mediator', 'forgiving', 'high-priest'], // 8–10
    ['faithful', 'trustworthy', 'promise', 'hope'], // 11
    ['disciplines', 'father', 'consuming-fire', 'unchanging'], // 12–13
  ],
  James: [
    ['generous', 'wise', 'unchanging', 'light'], // 1–2
    ['lifts-the-humble', 'present', 'healer', 'answers'], // 3–5
  ],
  '1 Peter': [
    ['hope', 'raises', 'holy', 'keeper'], // 1–2
    ['carries', 'shepherd', 'sustainer', 'restorer'], // 3–5
  ],
  '2 Peter': [
    ['powerful', 'provider', 'true'], // 1
    ['patient', 'returns', 'makes-new', 'just'], // 2–3
  ],
  '1 John': [
    ['light', 'forgiving', 'faithful', 'mediator'], // 1–2
    ['father', 'adopts', 'loving'], // 3
    ['loving', 'life', 'overcomes'], // 4–5
  ],
  '2 John': [
    ['true', 'loving', 'father'], // 1
  ],
  '3 John': [
    ['true', 'good', 'generous'], // 1
  ],
  Jude: [
    ['keeper', 'savior', 'glorious', 'eternal'], // 1
  ],
  // ---- Revelation ----
  Revelation: [
    ['alpha-omega', 'eternal', 'glorious', 'all-knowing'], // 1
    ['all-knowing', 'present', 'disciplines', 'sees'], // 2–3
    ['lamb', 'worthy', 'lion-of-judah', 'holy'], // 4–5
    ['just', 'true', 'judge', 'sovereign'], // 6–11
    ['overcomes', 'warrior', 'keeper'], // 12–14
    ['judge', 'righteous', 'just', 'king'], // 15–18
    ['king-of-kings', 'bridegroom', 'warrior', 'returns'], // 19–20
    ['makes-new', 'wipes-tears', 'shammah', 'morning-star'], // 21–22
  ],
};

// ---- Looking a passage up ----

/** Sections per book, with their stars, in order */
const BY_BOOK: Record<string, { from: number; to: number; stars: string[] }[]> = {};
for (const s of PASSAGE_FOCUS) {
  const list = (BY_BOOK[s.book] ??= []);
  list.push({ from: s.from, to: s.to, stars: SECTION_STARS[s.book]?.[list.length] ?? [] });
}

/** The stars of the section that holds this chapter ([] if unknown) */
export function starsForChapter(book: string, chapter: number): string[] {
  return BY_BOOK[book]?.find(s => chapter >= s.from && chapter <= s.to)?.stars ?? [];
}

/** The stars across a span of chapters: the most shared first, then in order of appearance (up to four) */
export function starsForPassage(book: string, chapter: number, endChapter?: number): string[] {
  const end = Math.max(chapter, endChapter ?? chapter);
  const count = new Map<string, number>();
  for (let ch = chapter; ch <= end; ch++) {
    for (const id of starsForChapter(book, ch)) count.set(id, (count.get(id) ?? 0) + 1);
  }
  return [...count.entries()]
    .map(([id, n], i) => ({ id, n, i }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .slice(0, 4)
    .map(x => x.id);
}
