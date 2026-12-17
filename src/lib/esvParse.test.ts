import { describe, it, expect } from 'vitest';
import { parseEsvResponse } from './bibleApi';

// Raw ESV API text, as returned for these passages
const REV_5 = 'Revelation 5:11–13\n\n  [11] Then I looked, and I heard around the throne and the living creatures and the elders the voice of many angels, numbering myriads of myriads and thousands of thousands, [12] saying with a loud voice,\n\n    “Worthy is the Lamb who was slain,\n    to receive power and wealth and wisdom and might\n    and honor and glory and blessing!”\n    \n    \n      [13] And I heard every creature in heaven and on earth and under the earth and in the sea, and all that is in them, saying,\n\n    “To him who sits on the throne and to the Lamb\n    be blessing and honor and glory and might forever and ever!” (ESV)';
const PS_23 = 'Psalm 23\n\nThe LORD Is My Shepherd\n\nA Psalm of David.\n\n    [1] The LORD is my shepherd; I shall not want.\n    [2]     He makes me lie down in green pastures.\n    He leads me beside still waters.\n    [3]     He restores my soul.\n    He leads me in paths of righteousness\n        for his name’s sake.\n    \n    \n    [4] Even though I walk through the valley of the shadow of death,\n        I will fear no evil,\n    for you are with me;\n        your rod and your staff,\n        they comfort me.\n    \n    \n    [5] You prepare a table before me\n        in the presence of my enemies;\n    you anoint my head with oil;\n        my cup overflows.\n    [6] Surely goodness and mercy shall follow me\n        all the days of my life,\n    and I shall dwell in the house of the LORD\n        forever. (ESV)';

describe('reading ESV text', () => {
  it('keeps a verse that runs on into poetry together (not as a heading)', () => {
    const p = parseEsvResponse({ passages: [REV_5], canonical: 'Revelation 5:11–13' }, { book: 'Revelation', chapter: 5, verse: 11, endVerse: 13 });
    const v12 = p.verses.find(v => v.number === 12)!;
    expect(v12.text).toBe('saying with a loud voice, “Worthy is the Lamb who was slain, to receive power and wealth and wisdom and might and honor and glory and blessing!”');
    expect(p.verses.find(v => v.number === 13)!.text).toMatch(/forever and ever!”$/);
    expect(p.blocks!.filter(b => b.type === 'heading')).toEqual([]);
  });

  it('still reads headings and superscriptions as headings', () => {
    const p = parseEsvResponse({ passages: [PS_23], canonical: 'Psalm 23' }, { book: 'Psalms', chapter: 23 });
    expect(p.blocks!.filter(b => b.type === 'heading').map(b => (b as { text: string }).text)).toEqual(['The LORD Is My Shepherd', 'A Psalm of David.']);
    expect(p.verses.map(v => v.number)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(p.verses[5].text).toMatch(/forever\.$/);
  });
});

describe('passages a reply cites', () => {
  it('finds bold references, labeled ones too, in order and without repeats', async () => {
    const { citedPassages } = await import('./sophiaMarkdown');
    const text = '- **God as Shepherd: Psalm 23:1** — …\n- **Ezekiel 34:11** — …\n- **John 10:11**, and again **John 10:11**\n- **Not a passage** here';
    expect(citedPassages(text).map(c => `${c.ref.book} ${c.ref.chapter}:${c.ref.verse}`)).toEqual(['Psalms 23:1', 'Ezekiel 34:11', 'John 10:11']);
  });
});
