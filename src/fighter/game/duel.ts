import { WordStream, rng } from './words';

export const DUEL_HP = 150;
export const DUEL_TIME = 90;
export type Winner = 'me' | 'foe' | 'draw';
/** Everything one side needs to know about the other. Counts only grow, so a lost message heals itself. */
export interface Side { word: number; typed: number; hits: number; bad: number }
export type DuelEvent =
  | { type: 'shot'; from: 'me' | 'foe'; count: number } | { type: 'miss' }
  | { type: 'word'; by: 'me' | 'foe' } | { type: 'over'; winner: Winner };

const fresh = (): Side => ({ word: 0, typed: 0, hits: 0, bad: 0 });

/**
 * One 1v1 fight. Both players see the same word. Every correct letter fires one bullet and takes
 * one health; whoever finishes the word first moves both players to the next one.
 */
export class DuelGame {
  me = fresh(); foe = fresh(); time = 0; over: Winner | null = null;
  private words: WordStream; private grace = 0;
  constructor(seed: number, hard: number, private judge: boolean, private emit: (e: DuelEvent) => void = () => {}) { this.words = new WordStream(seed, hard); }
  get word() { return this.words.at(this.me.word); }
  get next() { return this.words.at(this.me.word + 1); }
  get myHp() { return Math.max(0, DUEL_HP - this.foe.hits); }
  get foeHp() { return Math.max(0, DUEL_HP - this.me.hits); }
  get left() { return Math.max(0, DUEL_TIME - this.time); }
  speed(s: Side) { return this.time > 2 ? Math.round(s.hits / 5 / (this.time / 60)) : 0; }
  accuracy(s: Side) { const n = s.hits + s.bad; return n ? Math.round((s.hits / n) * 100) : 100; }

  key(ch: string) {
    if (this.over) return;
    if (this.word[this.me.typed] !== ch) {
      // The word has just changed under the player's fingers: forgive the old letters.
      if (this.time < this.grace) return;
      this.me.bad++; this.emit({ type: 'miss' });
      return;
    }
    this.grace = 0;
    this.me.typed++; this.me.hits++;
    this.emit({ type: 'shot', from: 'me', count: 1 });
    if (this.me.typed === this.word.length) { this.me.word++; this.me.typed = 0; this.emit({ type: 'word', by: 'me' }); }
    this.check();
  }

  foeState(s: Side) {
    if (this.over) return;
    if (s.hits > this.foe.hits) this.emit({ type: 'shot', from: 'foe', count: s.hits - this.foe.hits });
    this.foe = { word: Math.max(s.word, this.foe.word), typed: s.typed, hits: Math.max(s.hits, this.foe.hits), bad: s.bad };
    if (this.foe.word > this.me.word) {
      this.me.word = this.foe.word; this.me.typed = 0; this.grace = this.time + 0.45;
      this.emit({ type: 'word', by: 'foe' });
    }
    this.check();
  }
  /** How far the other player is in the word on screen. */
  get foeTyped() { return this.foe.word === this.me.word ? this.foe.typed : 0; }

  update(dt: number) { if (!this.over) { this.time += dt; this.check(); } }
  private check() {
    if (!this.judge || (this.myHp > 0 && this.foeHp > 0 && this.left > 0)) return;
    this.finish(this.myHp === this.foeHp ? 'draw' : this.myHp > this.foeHp ? 'me' : 'foe');
  }
  finish(winner: Winner) { if (!this.over) { this.over = winner; this.emit({ type: 'over', winner }); } }
}

export const BOT_LEVELS = 20;
/** Bot speed: 10 WPM at level 1, 80 WPM at level 20. */
export const botWpm = (level: number) => Math.round(10 + (70 * (level - 1)) / (BOT_LEVELS - 1));
const BOTS = ['Rusty', 'Bolt', 'Pixel', 'Gizmo', 'Turbo'];
export const botName = (level: number) => `${BOTS[Math.floor((level - 1) / 4)]} Bot`;

/** Types the shared word at the level's speed, with human-looking rhythm and slips. */
export class BotPlayer {
  private side = fresh(); private wait: number; private r = rng(Math.random() * 1e9);
  constructor(private game: DuelGame, private level: number) { this.wait = 0.9 + this.r() * 0.5; }
  update(dt: number) {
    const g = this.game;
    if (g.over) return;
    if (g.me.word > this.side.word) { this.side.word = g.me.word; this.side.typed = 0; this.wait = Math.max(this.wait, 0.25); }
    this.wait -= dt;
    while (this.wait <= 0 && !g.over) {
      if (this.r() < 0.04) { this.side.bad++; this.wait += this.gap(); continue; }
      const len = g.word.length;
      this.side.hits++; this.side.typed++;
      if (this.side.typed >= len) { this.side.word++; this.side.typed = 0; }
      g.foeState({ ...this.side });
      this.wait += this.gap();
    }
  }
  private gap() { return (12 / botWpm(this.level)) * (0.6 + this.r() * 0.8) * 0.96; }
}
