import { pickWord, rng, type Rng } from './words';

export const LEVELS = 20;
export const TOP_WPM = 70;
const FIRST_WPM = 12;
/** Typing speed a level asks for: 12 WPM at level 1, 70 WPM at level 20. */
export const levelWpm = (level: number) => Math.round(FIRST_WPM + ((TOP_WPM - FIRST_WPM) * (Math.min(level, LEVELS) - 1)) / (LEVELS - 1));
export const levelGhosts = (level: number) => 7 + Math.round(level * 0.9);

export const SOLO_HITS = 3;
export const SOLO_CLEARS = 3;

export interface Ghost {
  id: number; word: string; typed: number; pos: number; speed: number; lane: number; kind: number;
  /** Seconds since the last letter landed; the ghost pops shortly after. */
  dying: number | null;
}
export type SoloEvent =
  | { type: 'shot'; ghost: Ghost; last: boolean } | { type: 'miss' } | { type: 'clear' } | { type: 'bite'; ghost: Ghost }
  | { type: 'pop'; ghost: Ghost } | { type: 'level'; level: number } | { type: 'over'; won: boolean };

export class SoloGame {
  /** Hits left. The third ghost that reaches the player ends the game. */
  hits = SOLO_HITS; clears = SOLO_CLEARS; score = 0; combo = 0; bestCombo = 0; kills = 0; ok = 0; bad = 0; time = 0;
  over: 'won' | 'lost' | null = null;
  ghosts: Ghost[] = [];
  target: Ghost | null = null;
  private left: number; private wait = 0.8; private id = 0; private r: Rng; private rest = 0;
  constructor(public level = 1, seed = Date.now(), private emit: (e: SoloEvent) => void = () => {}) {
    this.r = rng(seed);
    this.left = levelGhosts(level);
  }
  get wpm() { return this.time > 2 ? Math.round(this.ok / 5 / (this.time / 60)) : 0; }
  get accuracy() { const n = this.ok + this.bad; return n ? Math.round((this.ok / n) * 100) : 100; }
  get remaining() { return this.left + this.ghosts.filter(g => g.dying === null).length; }

  private spawn() {
    const live = this.ghosts.filter(g => g.dying === null);
    let word = '';
    for (let i = 0; i < 60; i++) {
      word = pickWord(this.r, (this.level - 1) / (LEVELS - 1));
      if (!live.some(g => g.word[0] === word[0])) break;
    }
    const pace = ((word.length + 1) / 5 / levelWpm(this.level)) * 60;
    const used = live.slice(-2).map(g => g.lane);
    const lanes = [0, 1, 2].filter(l => !used.includes(l));
    this.ghosts.push({ id: ++this.id, word, typed: 0, pos: 0, speed: 1 / Math.max(5, pace * 2.6 + 1.5), lane: lanes[Math.floor(this.r() * lanes.length)], kind: Math.floor(this.r() * 3), dying: null });
    this.left--;
    this.wait = pace;
  }

  update(dt: number) {
    if (this.over) return;
    if (this.rest > 0) { this.rest -= dt; return; }
    if (this.left || this.ghosts.length) this.time += dt;
    this.wait -= dt;
    // Fewer than two ghosts on screen brings the next one early, so a fast typist never waits.
    if (this.ghosts.filter(g => g.dying === null).length < 2) this.wait = Math.min(this.wait, 0.4);
    if (this.left > 0 && this.wait <= 0) this.spawn();
    for (const g of [...this.ghosts]) {
      if (g.dying !== null) {
        g.dying += dt;
        if (g.dying > 0.16) { this.ghosts = this.ghosts.filter(x => x !== g); this.emit({ type: 'pop', ghost: g }); }
        continue;
      }
      g.pos += g.speed * dt;
      if (g.pos >= 1) {
        this.ghosts = this.ghosts.filter(x => x !== g);
        if (this.target === g) this.target = null;
        this.hits--;
        this.combo = 0;
        this.emit({ type: 'bite', ghost: g });
        if (this.hits <= 0) { this.over = 'lost'; this.emit({ type: 'over', won: false }); return; }
      }
    }
    if (!this.left && !this.ghosts.length) {
      if (this.level >= LEVELS) { this.over = 'won'; this.emit({ type: 'over', won: true }); return; }
      this.level++;
      this.left = levelGhosts(this.level);
      this.hits = Math.min(SOLO_HITS, this.hits + 1);
      this.wait = 0.2; this.rest = 1.6;
      this.emit({ type: 'level', level: this.level });
    }
  }

  key(ch: string) {
    if (this.over) return;
    if (!this.target) {
      // The closest ghost whose word starts with this letter.
      this.target = this.ghosts.filter(g => g.dying === null && g.word[0] === ch).sort((a, b) => b.pos - a.pos)[0] ?? null;
    }
    const g = this.target;
    if (!g || g.word[g.typed] !== ch) {
      if (this.ghosts.some(x => x.dying === null)) { this.bad++; this.combo = 0; this.emit({ type: 'miss' }); }
      return;
    }
    g.typed++; this.ok++; this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.score += 10 + Math.min(20, Math.floor(this.combo / 10) * 2);
    const last = g.typed === g.word.length;
    this.emit({ type: 'shot', ghost: g, last });
    if (last) {
      g.dying = 0; this.target = null; this.kills++;
      this.score += g.word.length * 5 * this.level;
    }
  }
  /** Space bar: removes every ghost on screen, without score. An empty screen does not use a chance. */
  clear() {
    const live = this.ghosts.filter(g => g.dying === null);
    if (this.over || !this.clears || !live.length) return;
    this.clears--; this.target = null; this.kills += live.length;
    for (const g of live) g.dying = 0;
    this.emit({ type: 'clear' });
  }
  /** Lets go of the current ghost so another one can be picked. */
  release() { if (this.target) { this.target.typed = 0; this.target = null; } }
}
