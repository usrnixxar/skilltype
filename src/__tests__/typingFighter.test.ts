import { describe, expect, it } from 'vitest';
import { LEVELS, SoloGame, levelWpm } from '../fighter/game/solo';
import { BotPlayer, DUEL_HP, DuelGame, botWpm } from '../fighter/game/duel';
import { newCode } from '../fighter/net/online';
import { ALL_WORDS, WordStream } from '../fighter/game/words';
import { publicName } from '../fighter/profile';

/** Plays solo at a steady typing speed. */
function playSolo(wpmAt: (level: number) => number, seed: number) {
  const g = new SoloGame(1, seed);
  let wait = 0;
  for (let i = 0; i < 60 * 60 * 30 && !g.over; i++) {
    g.update(1 / 60); wait -= 1 / 60;
    if (wait > 0) continue;
    const t = g.target ?? g.ghosts.filter(x => x.dying === null).sort((a, b) => b.pos - a.pos)[0];
    if (!t) { wait = 0; continue; }
    g.key(t.word[t.typed]);
    wait += 12 / wpmAt(g.level);
  }
  return g;
}
describe('solo', () => {
  it('rises from 12 to 70 WPM over 20 levels', () => {
    expect(levelWpm(1)).toBe(12); expect(levelWpm(LEVELS)).toBe(70);
    for (let l = 2; l <= LEVELS; l++) expect(levelWpm(l)).toBeGreaterThan(levelWpm(l - 1));
  });
  it('can be finished by someone typing a little faster than each level asks', () => {
    for (const s of [1, 2, 3]) expect(playSolo(l => levelWpm(l) * 1.2 + 2, s).over).toBe('won');
  });
  it('stops a slow typist in the middle', () => {
    const g = playSolo(() => 30, 4);
    expect(g.over).toBe('lost'); expect(g.level).toBeGreaterThan(4); expect(g.level).toBeLessThan(14);
  });
});
describe('solo hits and clears', () => {
  it('ends on the third ghost that gets through', () => {
    let bites = 0; const g = new SoloGame(5, 8, e => { if (e.type === 'bite') bites++; });
    for (let i = 0; i < 60 * 60 && !g.over; i++) g.update(1 / 60);
    expect(g.over).toBe('lost'); expect(bites).toBe(3);
  });
  it('clears the screen three times, and never on an empty screen', () => {
    const g = new SoloGame(5, 8); g.clear(); expect(g.clears).toBe(3);
    for (let n = 2; n >= 0; n--) {
      while (!g.ghosts.some(x => x.dying === null)) g.update(1 / 60);
      g.clear(); expect(g.ghosts.every(x => x.dying !== null)).toBe(true); expect(g.clears).toBe(n);
    }
    while (!g.ghosts.some(x => x.dying === null)) g.update(1 / 60);
    g.clear(); expect(g.ghosts.some(x => x.dying === null)).toBe(true);
  });
});
it('room IDs are five digits', () => { for (let i = 0; i < 500; i++) expect(newCode()).toMatch(/^[1-9]\d{4}$/); });
describe('duel', () => {
  it('gives both players the same words', () => {
    const a = new WordStream(77, 0.5), b = new WordStream(77, 0.5);
    for (let i = 0; i < 200; i++) expect(a.at(i)).toBe(b.at(i));
  });
  it('takes one health per letter and moves both on when one finishes', () => {
    const a = new DuelGame(5, 0.4, true), b = new DuelGame(5, 0.4, false);
    const w = a.word;
    b.key(w[0]); a.foeState({ ...b.me });
    for (const c of w) a.key(c);
    b.foeState({ ...a.me });
    expect(b.myHp).toBe(DUEL_HP - w.length); expect(a.myHp).toBe(DUEL_HP - 1);
    expect(b.word).toBe(a.word); expect(b.word).not.toBe(w);
    b.key('~'); expect(b.me.bad).toBe(0);
  });
  it('bot speed follows its level', () => {
    for (const level of [1, 10, 20]) {
      const g = new DuelGame(9, 0.4, false), bot = new BotPlayer(g, level);
      for (let i = 0; i < 60 * 60; i++) { g.update(1 / 60); bot.update(1 / 60); }
      expect(Math.abs(g.speed(g.foe) - botWpm(level))).toBeLessThan(botWpm(level) * 0.2 + 2);
    }
  });
  it('faster typist wins', () => {
    const g = new DuelGame(3, 0.4, true), bot = new BotPlayer(g, 5);
    let t = 0;
    for (let i = 0; i < 6000 && !g.over; i++) { g.update(1 / 60); bot.update(1 / 60); t += 1 / 60; if (t > 0.24) { t = 0; g.key(g.word[g.me.typed]); } }
    expect(g.over).toBe('me');
  });
});
it('words are plain lowercase', () => { for (const w of ALL_WORDS) expect(w).toMatch(/^[a-z]{3,10}$/); });
it('names shown to other players', () => {
  for (const ok of ['Nisar', 'Mohammad Arman', 'Gandhi', 'Tara 07', 'Krishna Kumar', 'आरव शर्मा']) expect(publicName(ok)).toBe(ok);
  for (const bad of ['ch0otiya', 'f.u.c.k', 'Allah', 'Shri Ram']) expect(publicName(bad)).toBe('Hidden name');
  expect(publicName('<b>')).toBe('b');
});
