// ============ The constellation: ways God reveals Himself ============
//
// Every star is something true of God, drawn from across Scripture: His names,
// the names and titles of Jesus, the Holy Spirit, His character, how He cares
// for His people, and what He does to save them (WL's core: God, not the reader,
// is the main character). A reader's engagement makes the stars it touches shine;
// stars that light up together connect. Over time the sky shows how God has been
// meeting them, and how that has changed. The first sixteen ids are Portraits of
// God's attributes, so everything already recorded there still counts.

export type StarGroup = 'names' | 'jesus' | 'spirit' | 'character' | 'cares' | 'saves';

export const GROUP_LABEL: Record<StarGroup, string> = {
  names: 'His names',
  jesus: 'Jesus',
  spirit: 'The Holy Spirit',
  character: 'Who He is',
  cares: 'How He cares',
  saves: 'How He saves',
};

export interface Star {
  id: string;
  /** "The God of hope" */
  name: string;
  /** "Hope" (on the sky) */
  label: string;
  /** One line about Him */
  summary: string;
  /** Where Scripture shows Him this way */
  anchor: string;
  group: StarGroup;
  /** Place in the sky (0–1000 by 0–600) */
  x: number;
  y: number;
}

type Def = [id: string, name: string, label: string, summary: string, anchor: string, group: StarGroup];

const DEFS: Def[] = [
  // ---- Portraits of God (same ids as before) ----
  ['faithful', 'The faithful God', 'Faithful', 'He keeps every promise.', 'Lamentations 3:22–23', 'character'],
  ['loving', 'The God who loves', 'Love', 'His love is steadfast and everlasting.', '1 John 4:16', 'character'],
  ['holy', 'The holy God', 'Holy', 'He is set apart, pure, and perfect.', 'Isaiah 6:3', 'character'],
  ['merciful', 'The God of mercy', 'Mercy', 'He does not treat us as our sins deserve.', 'Psalm 103:10', 'saves'],
  ['gracious', 'The God of grace', 'Grace', 'He gives what we could never earn.', 'Ephesians 2:8', 'saves'],
  ['just', 'The just God', 'Just', 'He always does what is right.', 'Deuteronomy 32:4', 'character'],
  ['sovereign', 'The sovereign God', 'Sovereign', 'He rules over all things.', 'Psalm 103:19', 'character'],
  ['good', 'The good God', 'Good', 'Everything He does is good.', 'Psalm 34:8', 'character'],
  ['wise', 'The God of wisdom', 'Wisdom', 'His understanding has no limit.', 'Romans 11:33', 'character'],
  ['present', 'The God who is near', 'Near', 'He is with you and never leaves.', 'Psalm 139:7', 'cares'],
  ['patient', 'The patient God', 'Patient', 'He is slow to anger, giving time to turn back.', '2 Peter 3:9', 'character'],
  ['powerful', 'The almighty God', 'Almighty', 'Nothing is too hard for Him.', 'Jeremiah 32:17', 'character'],
  ['provider', 'The God who provides', 'Provider', 'He supplies every need.', 'Philippians 4:19', 'cares'],
  ['redeemer', 'The Redeemer', 'Redeemer', 'He buys back and restores His people.', 'Isaiah 44:24', 'saves'],
  ['shepherd', 'The Good Shepherd', 'Shepherd', 'He leads, guards, and cares for His own.', 'Psalm 23:1', 'cares'],
  ['unchanging', 'The unchanging God', 'Unchanging', 'He is the same yesterday, today, and forever.', 'Hebrews 13:8', 'character'],

  // ---- His names ----
  ['elohim', 'Elohim, the Creator God', 'Elohim', 'In the beginning, God: mighty, and the maker of all.', 'Genesis 1:1', 'names'],
  ['i-am', 'I AM WHO I AM', 'I AM', 'He simply is: without beginning, needing nothing.', 'Exodus 3:14', 'names'],
  ['yahweh', 'The LORD (Yahweh)', 'Yahweh', 'The personal name He gives His people, the God who is there.', 'Exodus 6:2–3', 'names'],
  ['adonai', 'Adonai, the Lord and Master', 'Adonai', 'He is Lord of all, and rightly so.', 'Psalm 8:1', 'names'],
  ['el-shaddai', 'El Shaddai, God Almighty', 'El Shaddai', 'All-sufficient, more than enough for His promises.', 'Genesis 17:1', 'names'],
  ['el-elyon', 'El Elyon, God Most High', 'Most High', 'Above every power, every name, every throne.', 'Psalm 91:1', 'names'],
  ['el-roi', 'El Roi, the God who sees me', 'El Roi', 'He sees the overlooked, and knows them by name.', 'Genesis 16:13', 'names'],
  ['el-olam', 'El Olam, the Everlasting God', 'Everlasting', 'From everlasting to everlasting, He is God.', 'Isaiah 40:28', 'names'],
  ['jireh', 'Yahweh Yireh, the LORD will provide', 'Will Provide', 'On the mountain of the LORD it will be provided.', 'Genesis 22:14', 'names'],
  ['rapha', 'Yahweh Rapha, the LORD who heals', 'Healer', 'He heals bodies, hearts, and nations.', 'Exodus 15:26', 'names'],
  ['nissi', 'Yahweh Nissi, the LORD my banner', 'My Banner', 'He is the victory we rally around.', 'Exodus 17:15', 'names'],
  ['shalom', 'Yahweh Shalom, the LORD is peace', 'Peace', 'Wholeness, rest, and peace come from Him.', 'Judges 6:24', 'names'],
  ['raah', 'Yahweh Raah, the LORD my shepherd', 'My Shepherd', 'I shall not want.', 'Psalm 23:1', 'names'],
  ['tsidkenu', 'Yahweh Tsidkenu, the LORD our righteousness', 'Our Righteousness', 'He gives us the righteousness we could never have.', 'Jeremiah 23:6', 'names'],
  ['shammah', 'Yahweh Shammah, the LORD is there', 'Is There', 'Wherever His people are, He is there.', 'Ezekiel 48:35', 'names'],
  ['sabaoth', 'Yahweh Sabaoth, the LORD of hosts', 'Lord of Hosts', 'The commander of heaven’s armies.', '1 Samuel 17:45', 'names'],
  ['mekoddishkem', 'The LORD who makes you holy', 'Sanctifier', 'He sets His people apart for Himself.', 'Leviticus 20:8', 'names'],
  ['abba', 'Abba, Father', 'Abba', 'The closest, most trusting name a child can call Him.', 'Romans 8:15', 'names'],
  ['ancient-of-days', 'The Ancient of Days', 'Ancient of Days', 'Eternal, on the throne, judging with perfect wisdom.', 'Daniel 7:9', 'names'],
  ['rock', 'The Rock', 'Rock', 'Steady and unshakable when everything else moves.', 'Psalm 18:2', 'names'],

  // ---- Jesus ----
  ['immanuel', 'Immanuel, God with us', 'Immanuel', 'God came near, in the flesh.', 'Matthew 1:23', 'jesus'],
  ['word', 'The Word made flesh', 'The Word', 'The Word who was with God and was God, and dwelt among us.', 'John 1:14', 'jesus'],
  ['lamb', 'The Lamb of God', 'Lamb of God', 'Who takes away the sin of the world.', 'John 1:29', 'jesus'],
  ['bread', 'The Bread of Life', 'Bread of Life', 'Whoever comes to Him will never hunger.', 'John 6:35', 'jesus'],
  ['light-of-world', 'The Light of the World', 'Light of the World', 'Whoever follows Him will never walk in darkness.', 'John 8:12', 'jesus'],
  ['door', 'The Door', 'The Door', 'Whoever enters through Him will be saved.', 'John 10:9', 'jesus'],
  ['resurrection', 'The Resurrection and the Life', 'Resurrection', 'Death does not have the last word.', 'John 11:25', 'jesus'],
  ['way', 'The Way, the Truth, and the Life', 'The Way', 'No one comes to the Father except through Him.', 'John 14:6', 'jesus'],
  ['vine', 'The True Vine', 'True Vine', 'Remain in Him, and you will bear much fruit.', 'John 15:5', 'jesus'],
  ['living-water', 'The Living Water', 'Living Water', 'Whoever drinks the water He gives will never thirst.', 'John 4:14', 'jesus'],
  ['messiah', 'The Messiah, the Christ', 'Messiah', 'The anointed King every promise pointed to.', 'Matthew 16:16', 'jesus'],
  ['son-of-god', 'The Son of God', 'Son of God', 'The beloved Son, with whom the Father is well pleased.', 'Matthew 3:17', 'jesus'],
  ['son-of-man', 'The Son of Man', 'Son of Man', 'Who came to serve, and to give His life as a ransom.', 'Mark 10:45', 'jesus'],
  ['wonderful-counselor', 'Wonderful Counselor', 'Counselor', 'His wisdom is beyond all wonder.', 'Isaiah 9:6', 'jesus'],
  ['mighty-god', 'Mighty God', 'Mighty God', 'The child born to us is God Himself.', 'Isaiah 9:6', 'jesus'],
  ['prince-of-peace', 'The Prince of Peace', 'Prince of Peace', 'Of His peace there will be no end.', 'Isaiah 9:6–7', 'jesus'],
  ['alpha-omega', 'The Alpha and the Omega', 'Alpha and Omega', 'The first and the last, the beginning and the end.', 'Revelation 22:13', 'jesus'],
  ['king-of-kings', 'King of kings and Lord of lords', 'King of Kings', 'Every knee will bow.', 'Revelation 19:16', 'jesus'],
  ['high-priest', 'Our Great High Priest', 'High Priest', 'He sympathizes with our weakness and brings us near.', 'Hebrews 4:14–16', 'jesus'],
  ['mediator', 'The one Mediator', 'Mediator', 'He stands between God and us, and brings us together.', '1 Timothy 2:5', 'jesus'],
  ['cornerstone', 'The Cornerstone', 'Cornerstone', 'Rejected by the builders, now the foundation of it all.', 'Psalm 118:22', 'jesus'],
  ['bridegroom', 'The Bridegroom', 'Bridegroom', 'He loves His people as a groom loves his bride.', 'Revelation 19:7', 'jesus'],
  ['servant', 'The Suffering Servant', 'Servant', 'He was pierced for our transgressions.', 'Isaiah 53:5', 'jesus'],
  ['friend', 'The Friend of sinners', 'Friend', 'He calls us friends, and lays down His life for us.', 'John 15:13–15', 'jesus'],
  ['morning-star', 'The Bright Morning Star', 'Morning Star', 'The promise that the night is almost over.', 'Revelation 22:16', 'jesus'],
  ['firstborn', 'The Firstborn over all creation', 'Firstborn', 'Everything was made through Him and for Him.', 'Colossians 1:15–17', 'jesus'],
  ['lion-of-judah', 'The Lion of the tribe of Judah', 'Lion of Judah', 'The conquering King, worthy to open the scroll.', 'Revelation 5:5', 'jesus'],
  ['teacher', 'The Teacher', 'Teacher', 'He taught as one with authority.', 'Matthew 7:29', 'jesus'],
  ['physician', 'The Great Physician', 'Physician', 'He came for the sick, not the healthy.', 'Mark 2:17', 'jesus'],

  // ---- The Holy Spirit ----
  ['helper', 'The Helper', 'Helper', 'He is with you, and in you.', 'John 14:16–17', 'spirit'],
  ['spirit-of-truth', 'The Spirit of truth', 'Spirit of Truth', 'He guides you into all truth.', 'John 16:13', 'spirit'],
  ['intercedes', 'The Spirit who intercedes', 'Intercedes', 'When we don’t know what to pray, He prays for us.', 'Romans 8:26', 'spirit'],
  ['gives-gifts', 'The Spirit who gives gifts', 'Gives Gifts', 'He gives each one gifts for the good of all.', '1 Corinthians 12:7', 'spirit'],
  ['bears-fruit', 'The Spirit who grows fruit', 'Fruit', 'Love, joy, peace, patience, kindness…', 'Galatians 5:22–23', 'spirit'],
  ['breath', 'The breath of life', 'Breath of Life', 'He breathes life into dry bones.', 'Ezekiel 37:5', 'spirit'],
  ['seal', 'The Spirit who seals us', 'Sealed', 'The guarantee that we belong to Him.', 'Ephesians 1:13–14', 'spirit'],
  ['fire', 'The fire of the Spirit', 'Fire', 'He came with power at Pentecost.', 'Acts 2:3–4', 'spirit'],
  ['adoption', 'The Spirit of adoption', 'Adoption', 'He tells our spirit we are God’s children.', 'Romans 8:16', 'spirit'],

  // ---- Who He is ----
  ['eternal', 'The eternal God', 'Eternal', 'He has no beginning and no end.', 'Psalm 90:2', 'character'],
  ['all-knowing', 'The God who knows all', 'All-knowing', 'He knows every thought before you think it.', 'Psalm 139:1–4', 'character'],
  ['everywhere', 'The God who is everywhere', 'Everywhere', 'There is nowhere you can go from His presence.', 'Psalm 139:7–10', 'character'],
  ['righteous', 'The righteous God', 'Righteous', 'All His ways are right and true.', 'Psalm 145:17', 'character'],
  ['true', 'The God of truth', 'Truth', 'He cannot lie; His word is truth.', 'Numbers 23:19', 'character'],
  ['glorious', 'The God of glory', 'Glory', 'The heavens declare His glory.', 'Psalm 19:1', 'character'],
  ['majestic', 'The majestic God', 'Majesty', 'How majestic is His name in all the earth.', 'Psalm 8:9', 'character'],
  ['beautiful', 'The beautiful God', 'Beauty', 'One thing I ask: to gaze on His beauty.', 'Psalm 27:4', 'character'],
  ['worthy', 'The God who is worthy', 'Worthy', 'Worthy of glory and honor and power.', 'Revelation 4:11', 'character'],
  ['jealous', 'The jealous God', 'Jealous', 'His love will not share us with lesser gods.', 'Exodus 34:14', 'character'],
  ['consuming-fire', 'The consuming fire', 'Consuming Fire', 'Holy, and to be worshiped with reverence and awe.', 'Hebrews 12:28–29', 'character'],
  ['compassionate', 'The compassionate God', 'Compassion', 'Like a father, He has compassion on His children.', 'Psalm 103:13', 'character'],
  ['kind', 'The kind God', 'Kindness', 'His kindness leads us to repentance.', 'Romans 2:4', 'character'],
  ['gentle', 'The gentle God', 'Gentle', 'Gentle and humble in heart.', 'Matthew 11:29', 'character'],
  ['humble', 'The God who humbled Himself', 'Humble', 'He emptied Himself, taking the form of a servant.', 'Philippians 2:7–8', 'character'],
  ['generous', 'The generous God', 'Generous', 'He gives to all generously, without reproach.', 'James 1:5', 'character'],
  ['trustworthy', 'The God you can trust', 'Trustworthy', 'Those who know His name put their trust in Him.', 'Psalm 9:10', 'character'],
  ['one', 'The one God', 'One', 'Hear, O Israel: the LORD is one.', 'Deuteronomy 6:4', 'character'],
  ['triune', 'Father, Son, and Spirit', 'Three in One', 'One God in three persons, a love that never began.', 'Matthew 28:19', 'character'],
  ['creator', 'The Creator', 'Creator', 'He made all things, and made you.', 'Psalm 139:13–14', 'character'],
  ['king', 'The King', 'King', 'He reigns forever, and His kingdom is coming.', 'Psalm 145:13', 'character'],
  ['judge', 'The Judge of all the earth', 'Judge', 'Will not the Judge of all the earth do right?', 'Genesis 18:25', 'character'],
  ['light', 'The God who is light', 'Light', 'In Him there is no darkness at all.', '1 John 1:5', 'character'],
  ['speaks', 'The God who speaks', 'Speaks', 'His word is living and active.', 'Hebrews 4:12', 'character'],
  ['hidden', 'The God who hides Himself', 'Hidden', 'Truly, You are a God who hides Himself, yet He is there.', 'Isaiah 45:15', 'character'],

  // ---- How He cares ----
  ['hope', 'The God of hope', 'Hope', 'He fills you with hope that does not disappoint.', 'Romans 15:13', 'cares'],
  ['refuge', 'The God who is our refuge', 'Refuge', 'He is a safe place in every storm.', 'Psalm 46:1', 'cares'],
  ['peace', 'The God of peace', 'Peace', 'He gives a peace the world can’t.', 'Philippians 4:7', 'cares'],
  ['healer', 'The God who heals', 'Heals', 'He binds up the brokenhearted.', 'Psalm 147:3', 'cares'],
  ['father', 'The Father', 'Father', 'He adopts you as His own child.', '1 John 3:1', 'cares'],
  ['sees', 'The God who sees', 'Sees', 'He sees you, and knows you by name.', 'Psalm 33:18', 'cares'],
  ['comforter', 'The God of all comfort', 'Comfort', 'He comforts us in all our troubles.', '2 Corinthians 1:3–4', 'cares'],
  ['strength', 'The God who is our strength', 'Strength', 'His power is made perfect in weakness.', 'Isaiah 40:29', 'cares'],
  ['rest', 'The God who gives rest', 'Rest', 'He gives rest to the weary.', 'Matthew 11:28', 'cares'],
  ['joy', 'The God of joy', 'Joy', 'In His presence there is fullness of joy.', 'Psalm 16:11', 'cares'],
  ['guide', 'The God who guides', 'Guide', 'He leads you in the way you should go.', 'Proverbs 3:5–6', 'cares'],
  ['hears', 'The God who hears', 'Hears', 'He hears the cry of the afflicted.', 'Psalm 34:17', 'cares'],
  ['answers', 'The God who answers prayer', 'Answers', 'Call to Me, and I will answer you.', 'Jeremiah 33:3', 'cares'],
  ['remembers', 'The God who remembers', 'Remembers', 'He remembered Noah, and He remembers you.', 'Genesis 8:1', 'cares'],
  ['shield', 'The God who is our shield', 'Shield', 'He is a shield around me.', 'Psalm 3:3', 'cares'],
  ['fortress', 'The fortress', 'Fortress', 'A mighty fortress, a strong tower.', 'Proverbs 18:10', 'cares'],
  ['hiding-place', 'The hiding place', 'Hiding Place', 'You are my hiding place; You protect me from trouble.', 'Psalm 32:7', 'cares'],
  ['keeper', 'The God who keeps you', 'Keeps', 'He who keeps you will not slumber.', 'Psalm 121:3–5', 'cares'],
  ['sustainer', 'The God who sustains', 'Sustains', 'Cast your burden on Him, and He will sustain you.', 'Psalm 55:22', 'cares'],
  ['carries', 'The God who carries you', 'Carries', 'Even to your old age, I will carry you.', 'Isaiah 46:4', 'cares'],
  ['delights', 'The God who delights in you', 'Delights', 'He rejoices over you with singing.', 'Zephaniah 3:17', 'cares'],
  ['fatherless', 'Father to the fatherless', 'Fatherless', 'A defender of widows, He sets the lonely in families.', 'Psalm 68:5–6', 'cares'],
  ['defender', 'The defender of the oppressed', 'Defends', 'He secures justice for the poor and the oppressed.', 'Psalm 146:7–9', 'cares'],
  ['weeps', 'The God who weeps with us', 'Weeps', 'Jesus wept.', 'John 11:35', 'cares'],
  ['disciplines', 'The God who disciplines in love', 'Disciplines', 'He disciplines those He loves, for our good.', 'Hebrews 12:6', 'cares'],
  ['potter', 'The Potter', 'Potter', 'We are the clay; He is shaping us.', 'Isaiah 64:8', 'cares'],
  ['gardener', 'The Gardener', 'Gardener', 'He prunes every branch so it bears more fruit.', 'John 15:1–2', 'cares'],
  ['sends', 'The God who sends', 'Sends', 'As the Father sent the Son, He sends us.', 'John 20:21', 'cares'],
  ['calls', 'The God who calls', 'Calls', 'He calls you by name; you are His.', 'Isaiah 43:1', 'cares'],
  ['blesses', 'The God who blesses', 'Blesses', 'The LORD bless you and keep you.', 'Numbers 6:24–26', 'cares'],
  ['equips', 'The God who equips', 'Equips', 'He equips you with everything good to do His will.', 'Hebrews 13:20–21', 'cares'],
  ['waits', 'The God who waits to be gracious', 'Waits', 'He longs to be gracious to you.', 'Isaiah 30:18', 'cares'],

  // ---- How He saves ----
  ['savior', 'The Savior', 'Savior', 'He came to seek and to save the lost.', 'Luke 19:10', 'saves'],
  ['deliverer', 'The God who rescues', 'Deliverer', 'He rescues His people from every enemy.', 'Exodus 14:13', 'saves'],
  ['forgiving', 'The God who forgives', 'Forgives', 'As far as the east is from the west.', 'Psalm 103:12', 'saves'],
  ['life', 'The God who gives life', 'Life', 'He gives life, and life to the full.', 'John 10:10', 'saves'],
  ['restorer', 'The God who restores', 'Restores', 'I will restore the years the locusts have eaten.', 'Joel 2:25', 'saves'],
  ['promise', 'The God who keeps covenant', 'Covenant', 'He binds Himself to His people by promise.', 'Genesis 15:5–6', 'saves'],
  ['warrior', 'The God who fights for you', 'Fights for You', 'The LORD will fight for you; you need only be still.', 'Exodus 14:14', 'saves'],
  ['makes-new', 'The God who makes all things new', 'Makes New', 'Behold, I am making all things new.', 'Revelation 21:5', 'saves'],
  ['makes-a-way', 'The God who makes a way', 'Makes a Way', 'He makes a way in the wilderness, rivers in the desert.', 'Isaiah 43:19', 'saves'],
  ['seeks', 'The God who seeks the lost', 'Seeks', 'He leaves the ninety-nine to find the one.', 'Luke 15:4', 'saves'],
  ['welcomes', 'The God who welcomes home', 'Welcomes', 'While he was still far off, his father ran to him.', 'Luke 15:20', 'saves'],
  ['reconciles', 'The God who reconciles', 'Reconciles', 'In Christ He reconciled the world to Himself.', '2 Corinthians 5:19', 'saves'],
  ['justifies', 'The God who justifies', 'Justifies', 'He declares the ungodly righteous through faith.', 'Romans 4:5', 'saves'],
  ['adopts', 'The God who adopts', 'Adopts', 'He chose us to be His children through Christ.', 'Ephesians 1:5', 'saves'],
  ['ransom', 'The God who pays the ransom', 'Ransom', 'He gave Himself as a ransom for all.', '1 Timothy 2:6', 'saves'],
  ['overcomes', 'The God who has overcome', 'Overcomes', 'Take heart; I have overcome the world.', 'John 16:33', 'saves'],
  ['works-for-good', 'The God who works all things for good', 'Works for Good', 'In all things God works for the good of those who love Him.', 'Romans 8:28', 'saves'],
  ['raises', 'The God who raises the dead', 'Raises', 'He who raised Christ will give life to your bodies too.', 'Romans 8:11', 'saves'],
  ['returns', 'The God who is coming again', 'Coming Again', 'I will come back and take you to be with Me.', 'John 14:3', 'saves'],
  ['wipes-tears', 'The God who wipes away every tear', 'Every Tear', 'No more death or mourning or crying or pain.', 'Revelation 21:4', 'saves'],
  ['turns-mourning', 'The God who turns mourning into dancing', 'Mourning to Dancing', 'He clothes us with joy.', 'Psalm 30:11', 'saves'],
  ['beauty-from-ashes', 'The God who gives beauty for ashes', 'Beauty for Ashes', 'A crown of beauty instead of ashes.', 'Isaiah 61:3', 'saves'],
  ['chooses-the-weak', 'The God who chooses the weak', 'Chooses the Weak', 'He chose the foolish and weak things to shame the strong.', '1 Corinthians 1:27', 'saves'],
  ['lifts-the-humble', 'The God who lifts up the humble', 'Lifts the Humble', 'He brings down rulers and lifts up the humble.', 'Luke 1:52', 'saves'],
];

// ---- Their places in the sky: well spaced, and the same every time (seeded) ----

function place(n: number): [number, number][] {
  let seed = 23;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let min = 64; min > 20; min -= 2) {
    const pts: [number, number][] = [];
    let tries = 0;
    while (pts.length < n && tries < 40000) {
      tries++;
      const x = 30 + rand() * 940;
      const y = 30 + rand() * 540;
      if (pts.every(([px, py]) => Math.hypot(px - x, py - y) >= min)) pts.push([Math.round(x), Math.round(y)]);
    }
    if (pts.length === n) return pts;
    seed = 23 + min;
  }
  return Array.from({ length: n }, (_, i) => [30 + ((i * 97) % 940), 30 + ((i * 53) % 540)]);
}

const PLACES = place(DEFS.length);

export const STARS: Star[] = DEFS.map(([id, name, label, summary, anchor, group], i) => ({ id, name, label, summary, anchor, group, x: PLACES[i][0], y: PLACES[i][1] }));

export const STAR_IDS = new Set(STARS.map(s => s.id));

export const getStar = (id: string) => STARS.find(s => s.id === id);
