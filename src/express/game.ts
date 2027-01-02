import { hits, typing, type Layout, type Typed } from './keys';
import { LAST_STATION, WORDS, type Lang } from './words';

export const LIVES = 3, WORDS_PER_STATION = 8, GAP = 860;
export type Speed = 'easy' | 'normal' | 'fast';
const WPM = [8, 10, 12, 14, 17, 20, 23, 26, 30, 34, 39, 45];
const PACE: Record<Speed, number> = { easy: 0.7, normal: 1, fast: 1.35 };

/** Seconds to type a word before the train reaches the gate. Hindi and Urdu, and the phone keys, get more time. */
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
export type GameEvent = 'letter' | 'wrong' | 'gate' | 'brake' | 'arrived' | 'stopped';

/** One station: eight words, three lives, one train. Distances are in scene units. */
export class Journey {
  words: string[]; index = 0; done = 0; word!: Typed; lives = LIVES; score = 0; right = 0; wrong = 0; time = 0;
  /** How far the train has gone, how fast, and where each gate stands. */
  travelled = 0; pace = 0; gates: { at: number; open: boolean }[] = [];
  state: 'run' | 'brake' | 'arrived' | 'stopped' = 'run';
  private left = 0; private total = 1; private wait = 0;
  constructor(public lang: Lang, public station: number, public layout: Layout, private speed: Speed, private tell: (e: GameEvent) => void, random = Math.random) {
    this.words = pickWords(lang, station, layout, random);
    this.next(0);
  }
  private next(i: number) {
    this.index = i; this.done = 0; this.word = typing(this.words[i], this.lang, this.layout)!;
    this.total = this.left = seconds(this.word.strokes.length, this.station, this.speed, this.lang, this.layout);
    this.gates.push({ at: Math.max(this.travelled, this.gates[i - 1]?.at ?? 0) + GAP, open: false });
  }
  get wpm() { return this.time < 1 ? 0 : Math.round(this.right / 5 / (this.time / 60)); }
  get accuracy() { const all = this.right + this.wrong; return all ? Math.round((100 * this.right) / all) : 100; }
  get stroke() { return this.word.strokes[this.done]; }
  get over() { return this.state === 'arrived' || this.state === 'stopped'; }

  key(key: string) {
    if (this.state !== 'run') return;
    if (!hits(this.stroke, key, this.layout)) { this.wrong++; this.tell('wrong'); return; }
    this.right++; this.done++; this.score += 10 + this.station;
    if (this.done < this.word.strokes.length) { this.tell('letter'); return; }
    this.score += Math.round(50 * (this.left / this.total)) + 20;
    this.gates[this.index].open = true; this.tell('gate'); this.forward();
  }
  private forward() {
    if (this.index + 1 < this.words.length) { this.state = 'run'; this.next(this.index + 1); } else { this.state = 'arrived'; this.done = this.word.strokes.length; this.tell('arrived'); }
  }
  update(dt: number) {
    if (this.state === 'run') {
      this.time += dt; this.left -= dt;
      const gap = this.gates[this.index].at - this.travelled;
      if (this.left <= 0) { this.travelled += Math.max(0, gap); this.pace = 0; this.lives--; this.state = 'brake'; this.wait = 1.2; this.tell('brake'); return; }
      // The train always reaches the gate exactly when the time is over.
      const wanted = gap / Math.max(0.15, this.left); this.pace += (wanted - this.pace) * Math.min(1, dt * 4);
      this.travelled = Math.min(this.travelled + this.pace * dt, this.gates[this.index].at);
    } else if (this.state === 'brake') {
      this.wait -= dt;
      if (this.wait > 0) return;
      if (this.lives <= 0) { this.state = 'stopped'; this.tell('stopped'); return; }
      this.gates[this.index].open = true; this.forward();
    } else if (this.state === 'arrived') { this.pace += (260 - this.pace) * Math.min(1, dt * 2); this.travelled += this.pace * dt; }
  }
}
