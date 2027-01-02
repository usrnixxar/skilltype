import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAGES, renderPage, sitemap } from '../site/pages';
import { KRUTI_KEYS, INSCRIPT_KEYS, URDU_KEYS } from '../site/keyboard';
import { wordsFor } from '../site/testWords';
import { typing } from '../express/keys';

const html = PAGES.map(p => ({ p, text: renderPage(p, '', p.script ? '/x.js' : '') }));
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
      const path = url.split('?')[0]; if (path === '/x.js') continue;
      expect(paths.has(path) || existsSync(`public${path}`), `${p.path} -> ${url}`).toBe(true);
    }
  });
  it('are all in the sitemap, and robots.txt names it', () => {
    for (const p of PAGES) expect(sitemap()).toContain(`<loc>https://skilltype.in${p.path}</loc>`);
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
