import { hits, typing, type Layout, type Typed } from './keys';
import { LAST_STATION, WORDS, type Lang } from './words';

export const LIVES = 3, WORDS_PER_STATION = 8;
export type Speed = 'easy' | 'normal' | 'fast';
const WPM = [8, 10, 12, 14, 17, 20, 23, 26, 30, 34, 39, 45];
const PACE: Record<Speed, number> = { easy: 0.7, normal: 1, fast: 1.35 };

/** Seconds to type a word before the train reaches the rock. Hindi and Urdu, and the phone keys, get more time. */
export function seconds(strokes: number, station: number, speed: Speed, lang: Lang, layout: Layout): number {
  const wpm = WPM[Math.min(station, LAST_STATION) - 1] * PACE[speed] * (lang === 'en' ? 1 : 0.7) * (layout === 'pad' ? (lang === 'en' ? 0.9 : 0.75) : 1);
  return 2 + strokes / ((wpm * 5) / 60);
}
export function pickWords(lang: Lang, station: number, layout: Layout, random = Math.random): string[] {
  const groups = WORDS[lang].map(g => g.split(' ').filter(w => typing(w, lang, layout)));
  const pool = station <= 3 ? [groups[0]] : station <= 6 ? [groups[0], groups[1], groups[1]] : station <= 8 ? [groups[1]] : station <= 10 ? [groups[1], groups[2], groups[2]] : [groups[2]];
  const out: string[] = [];
  while (out.length < WORDS_PER_STATION) { const g = pool[out.length % pool.length], w = g[Math.floor(random() * g.length)]; if (!out.includes(w)) out.push(w); }
  return out;
}
export type GameEvent = 'letter' | 'wrong' | 'blast' | 'crash' | 'arrived' | 'stopped';

/** One station: eight words, three lives, one train. Distances are in scene units. */
export class Journey {
  words: string[]; index = 0; done = 0; word!: Typed; lives = LIVES; score = 0; right = 0; wrong = 0; time = 0;
  /** How far the train has gone, how fast, and where each rock lies. */
  travelled = 0; pace = 0; rocks: { at: number; gone: boolean }[] = [];
  /** Every shot of the cannon: which rock, and how much of the word is typed. The scene draws them. */
  shots: { rock: number; share: number }[] = [];
  /** The distance at which a new rock comes into view. */
  private room = 860;
  state: 'run' | 'crash' | 'arrived' | 'stopped' = 'run';
  private left = 0; private total = 1; private wait = 0;
  constructor(public lang: Lang, public station: number, public layout: Layout, private speed: Speed, private tell: (e: GameEvent) => void, random = Math.random) {
    this.words = pickWords(lang, station, layout, random);
    this.next(0);
  }
  private next(i: number) {
    this.index = i; this.done = 0; this.word = typing(this.words[i], this.lang, this.layout)!;
    this.total = this.left = seconds(this.word.strokes.length, this.station, this.speed, this.lang, this.layout);
    this.rocks.push({ at: Math.max(this.travelled + this.room, (this.rocks[i - 1]?.at ?? -999) + 230), gone: false });
  }
  /** Narrow screens see less of the track, so their rocks start nearer. */
  see(room: number) { this.room = room; if (this.index === 0 && this.travelled < 60) this.rocks[0].at = Math.max(room, this.travelled + 1); }
  get wpm() { return this.time < 1 ? 0 : Math.round(this.right / 5 / (this.time / 60)); }
  get accuracy() { const all = this.right + this.wrong; return all ? Math.round((100 * this.right) / all) : 100; }
  get stroke() { return this.word.strokes[this.done]; }
  get over() { return this.state === 'arrived' || this.state === 'stopped'; }

  key(key: string) {
    if (this.state !== 'run') return;
    if (!hits(this.stroke, key, this.layout)) { this.wrong++; this.tell('wrong'); return; }
    this.right++; this.done++; this.score += 10 + this.station;
    this.shots.push({ rock: this.index, share: this.done / this.word.strokes.length });
    if (this.done < this.word.strokes.length) { this.tell('letter'); return; }
    this.score += Math.round(50 * (this.left / this.total)) + 20;
    this.rocks[this.index].gone = true; this.tell('blast'); this.forward();
  }
  private forward() {
    if (this.index + 1 < this.words.length) { this.state = 'run'; this.next(this.index + 1); } else { this.state = 'arrived'; this.done = this.word.strokes.length; this.tell('arrived'); }
  }
  update(dt: number) {
    if (this.state === 'run') {
      this.time += dt; this.left -= dt;
      const gap = this.rocks[this.index].at - this.travelled;
      if (this.left <= 0) { this.travelled += Math.max(0, gap); this.pace = 0; this.lives--; this.state = 'crash'; this.wait = 1.2; this.tell('crash'); return; }
      // The train always reaches the rock exactly when the time is over.
      const wanted = gap / Math.max(0.15, this.left); this.pace += (wanted - this.pace) * Math.min(1, dt * 4);
      this.travelled = Math.min(this.travelled + this.pace * dt, this.rocks[this.index].at);
    } else if (this.state === 'crash') {
      this.wait -= dt;
      if (this.wait > 0) return;
      if (this.lives <= 0) { this.state = 'stopped'; this.tell('stopped'); return; }
      this.rocks[this.index].gone = true; this.forward();
    } else if (this.state === 'arrived') { this.pace += (260 - this.pace) * Math.min(1, dt * 2); this.travelled += this.pace * dt; }
  }
}
