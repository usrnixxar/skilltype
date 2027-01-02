import { describe, expect, it } from 'vitest';
import { LAYOUTS, PAD, typing, type Layout } from '../express/keys';
import { Journey, seconds, WORDS_PER_STATION, type GameEvent } from '../express/game';
import { LAST_STATION, STATIONS, WORDS, type Lang } from '../express/words';

const LANGS: Lang[] = ['en', 'hi', 'ur'];
const keys = (w: string, l: Lang, k: Layout) => typing(w, l, k)?.strokes.map(s => s.key).join('');

describe('Word Express typing', () => {
  it('can type every word with every keyboard, and each word only once in the list', () => {
    for (const l of LANGS) {
      const all = WORDS[l].join(' ').split(' '), layouts: Layout[] = [...LAYOUTS[l].map(x => x[0]), 'pad'];
      expect(new Set(all).size).toBe(all.length);
      for (const w of all) for (const k of layouts) expect(typing(w, l, k)?.parts.join(''), `${w} ${k}`).toBe(w);
    }
  });
  it('has every needed letter on the phone keys', () => {
    for (const l of LANGS) { const have = new Set(PAD[l].join('')); for (const c of WORDS[l].join('').replace(/ /g, '')) expect(have.has(c), c).toBe(true); }
  });
  it('types Kruti Dev the way typists do', () => {
    expect(keys('भारत', 'hi', 'kruti')).toBe('Hkkjr'); expect(keys('हिन्दी', 'hi', 'kruti')).toBe('fgUnh'); expect(keys('शिक्षा', 'hi', 'kruti')).toBe("f'k{kk");
    expect(keys('प्रकाश', 'hi', 'kruti')).toBe("izdk'k"); expect(keys('मित्र', 'hi', 'kruti')).toBe('fe='); expect(keys('घर', 'hi', 'kruti')).toBe('?kj');
    expect(keys('کتاب', 'ur', 'phonetic')).toBe('ktab'); expect(keys('ہاتھ', 'ur', 'phonetic')).toBe('oatH');
  });
  it('has a name for every station in every language', () => { for (const l of LANGS) expect(STATIONS[l]).toHaveLength(LAST_STATION); });
});

describe('Word Express journey', () => {
  const play = (layout: Layout = 'qwerty', lang: Lang = 'en') => { const seen: GameEvent[] = []; return { seen, g: new Journey(lang, 1, layout, 'normal', e => seen.push(e)) }; };
  it('reaches the station when every word is typed', () => {
    const { g, seen } = play('kruti', 'hi');
    while (!g.over) { g.key(g.stroke.key); g.update(0.05); }
    expect(g.state).toBe('arrived'); expect(g.lives).toBe(3); expect(g.accuracy).toBe(100); expect(seen.filter(e => e === 'blast')).toHaveLength(WORDS_PER_STATION); expect(g.score).toBeGreaterThan(0);
  });
  it('stops after three missed rocks, and is exactly at the rock when time is over', () => {
    const { g, seen } = play(); let most = 0;
    for (let i = 0; i < 20000 && !g.over; i++) { g.update(0.02); most = Math.max(most, g.travelled - g.rocks[g.index].at); }
    expect(g.state).toBe('stopped'); expect(seen.filter(e => e === 'crash')).toHaveLength(3); expect(most).toBeLessThan(0.01); expect(g.travelled).toBeGreaterThan(860);
  });
  it('fires one shot for every right letter, and the last one breaks the whole rock', () => {
    const { g } = play(), n = g.word.strokes.length;
    for (let i = 0; i < n; i++) { g.key('#'); g.key(g.stroke.key); }
    expect(g.shots).toHaveLength(n); expect(g.shots[0].share).toBeCloseTo(1 / n); expect(g.shots[n - 1]).toEqual({ rock: 0, share: 1 }); expect(g.rocks[0].gone).toBe(true); expect(g.rocks[1].gone).toBe(false);
  });
  it('counts wrong keys and keeps the word', () => { const { g } = play(); const w = g.index; g.key('#'); expect(g.wrong).toBe(1); expect(g.done).toBe(0); expect(g.index).toBe(w); });
  it('gives less time at later stations', () => { expect(seconds(6, 12, 'normal', 'en', 'qwerty')).toBeLessThan(seconds(6, 1, 'normal', 'en', 'qwerty')); });
});
