import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAGES, renderPage, sitemap } from '../site/pages';
import { KRUTI_KEYS, INSCRIPT_KEYS, URDU_KEYS } from '../site/keyboard';
import { wordsFor } from '../site/testWords';
import { addRun, EMPTY, levelOf, streaks } from '../utils/progress';
import { COURSES, lessonItems } from '../site/lessons';
import { typing } from '../express/keys';

const html = PAGES.map(p => ({ p, text: renderPage(p, '', ['/x.js']) }));
describe('lessons', () => {
  it('ask only for keys that are known by then, and every lesson has enough text', () => {
    for (const c of COURSES) { const known = new Set<string>(); for (const l of c.units.flatMap(u => u.lessons)) {
      for (const k of l.keys) { expect(c.glyphs[k], `${l.id} ${k}`).toBeTruthy(); known.add(k); }
      const items = lessonItems(l.id); expect(items.length, l.id).toBeGreaterThan(20);
      if (l.kind === 'keys' || l.kind === 'review') for (const i of items) for (const s of i.strokes) { expect(known.has(s.key), `${l.id} ${s.key}`).toBe(true); expect(i.parts[s.part]).toBeTruthy(); }
    } }
  });
});
describe('progress', () => {
  it('adds runs, keeps the best stars and counts days in a row', () => {
    let p = addRun(EMPTY, 'lesson', { right: 100, wrong: 0, ms: 60000 }, 'english-1', '2027-01-01');
    expect([p.xp, p.lessons['english-1']]).toEqual([250, 3]);
    p = addRun(p, 'lesson', { right: 100, wrong: 50, ms: 60000 }, 'english-1', '2027-01-02'); expect([p.xp, p.lessons['english-1']]).toEqual([350, 3]);
    p = addRun(p, 'test', { right: 200, wrong: 0, ms: 60000 }, '', '2027-01-02'); expect([p.bestWpm, p.tests, p.ms]).toEqual([40, 1, 180000]);
    expect(addRun(p, 'game', { right: 0, wrong: 3, ms: 9000 })).toBe(p);
    expect(streaks(p.days, '2027-01-03')).toEqual({ best: 2, now: 2 }); expect(streaks(p.days, '2027-01-05').now).toBe(0);
  });
  it('has 25 levels that start at zero', () => { expect(levelOf(0)).toMatchObject({ level: 1, left: 400 }); expect(levelOf(400).level).toBe(2); expect(levelOf(1e9)).toMatchObject({ level: 25, left: 0, share: 1 }); });
});
describe('reading pages', () => {
  it('have their own title, description and one heading', () => {
    for (const key of ['path', 'title', 'description', 'h1'] as const) expect(new Set(PAGES.map(p => p[key])).size).toBe(PAGES.length);
    for (const { p, text } of html) {
      expect(p.title.length, p.path).toBeLessThanOrEqual(62); expect(p.description.length, p.path).toBeLessThanOrEqual(170);
      expect(text.match(/<h1/g), p.path).toHaveLength(1); expect(text).toContain(`rel="canonical" href="https://skilltype.in${p.path}"`);
    }
  });
  it('link only to addresses and pictures that exist', () => {
    const paths = new Set(['/', '/fighter/', '/express/', ...PAGES.map(p => p.path)]);
    for (const { p, text } of html) for (const [, url] of text.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const path = url.split(/[?#]/)[0]; if (path === '/x.js') continue;
      expect(paths.has(path) || existsSync(`public${path}`), `${p.path} -> ${url}`).toBe(true);
    }
  });
  it('are all in the sitemap, and robots.txt names it', () => {
    for (const p of PAGES.filter(x => !x.hidden)) expect(sitemap()).toContain(`<loc>https://skilltype.in${p.path}</loc>`);
    expect(readFileSync('public/robots.txt', 'utf8')).toContain('Sitemap: https://skilltype.in/sitemap.xml');
  });
  it('have keyboard charts that agree with the typing engine', () => {
    expect([KRUTI_KEYS.d, KRUTI_KEYS.k, KRUTI_KEYS['='], KRUTI_KEYS.D]).toEqual(['क', 'ा', 'त्र', 'क्']);
    expect([INSCRIPT_KEYS.k, INSCRIPT_KEYS.K]).toEqual(['क', 'ख']); expect([URDU_KEYS.h, URDU_KEYS.H]).toEqual(['ح', 'ھ']);
  });
  it('the Hindi and Urdu tests use only words that can be typed', () => {
    for (const [lang, layout] of [['hi', 'kruti'], ['hi', 'inscript'], ['ur', 'phonetic']] as const) { const w = wordsFor(lang, layout); expect(w.length).toBe(50); for (const x of w) expect(typing(x, lang, layout), x).not.toBeNull(); }
  });
});
describe('blog', () => {
  it('names the right keys for its Hindi examples', () => {
    const keys = (w: string, l: 'kruti' | 'inscript') => typing(w, 'hi', l)!.strokes.map(s => s.key).join('');
    expect(['कि', 'को', 'भारत', 'क्ष'].map(w => keys(w, 'kruti'))).toEqual(['fd', 'dks', 'Hkkjr', '{k']);
    expect(['कि', 'को', 'भारत', 'क्ष'].map(w => keys(w, 'inscript'))).toEqual(['kf', 'ka', 'Yejl', 'kd<']);
  });
});
