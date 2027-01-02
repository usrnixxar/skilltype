/** What a player has done so far: time, keys, lessons, tests and games. Kept in this browser, per account. */
export interface Progress {
  keys: number; ms: number; xp: number; tests: number; games: number;
  /** Lessons and tests only: a game also has waiting time, so it says little about speed. */
  right: number; wrong: number; typedMs: number;
  bestWpm: number; bestAccuracy: number; goal: number;
  days: Record<string, number>; lessons: Record<string, number>;
}
export const EMPTY: Progress = { keys: 0, ms: 0, xp: 0, tests: 0, games: 0, right: 0, wrong: 0, typedMs: 0, bestWpm: 0, bestAccuracy: 0, goal: 15, days: {}, lessons: {} };
export interface Run { right: number; wrong: number; ms: number }

const KEY = 'skilltype_progress:';
/** The account whose progress this is. Players without a login share "guest" on this computer. */
export function progressOwner(): string {
  try { const p = JSON.parse(localStorage.getItem('skilltype_active_player') || 'null'); return p?.id && p?.sessionToken ? p.id : 'guest'; } catch { return 'guest'; }
}
export function loadProgress(owner = progressOwner()): Progress {
  try { const p = JSON.parse(localStorage.getItem(KEY + owner) || '{}'); return { ...EMPTY, ...p, days: { ...p.days }, lessons: { ...p.lessons } }; } catch { return { ...EMPTY, days: {}, lessons: {} }; }
}
export function storeProgress(p: Progress, owner = progressOwner()): void {
  try { localStorage.setItem(KEY + owner, JSON.stringify(p)); } catch { /* private mode: nothing is kept */ }
}
/** A new account keeps what its player did in this browser before signing up. */
export function adoptGuestProgress(id: string): void {
  try {
    const guest = localStorage.getItem(KEY + 'guest');
    if (!guest || localStorage.getItem(KEY + id)) return;
    localStorage.setItem(KEY + id, guest); localStorage.removeItem(KEY + 'guest');
  } catch { /* private mode */ }
}
export const dayId = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const accuracyOf = (r: { right: number; wrong: number }) => r.right + r.wrong ? Math.round((100 * r.right) / (r.right + r.wrong)) : 0;
export const wpmOf = (right: number, ms: number) => ms > 1000 ? Math.round(right / 5 / (ms / 60000)) : 0;
/** One to three stars for a lesson, by accuracy. */
export const starsFor = (accuracy: number) => accuracy >= 97 ? 3 : accuracy >= 90 ? 2 : 1;

/** Adds a finished lesson, test or game. Every correct key is 1 XP, and each new lesson star is 50 more. */
export function addRun(p: Progress, kind: 'lesson' | 'test' | 'game', run: Run, lesson = '', day = dayId()): Progress {
  if (!run.right) return p;
  const n: Progress = { ...p, keys: p.keys + run.right, ms: p.ms + run.ms, xp: p.xp + run.right, days: { ...p.days, [day]: (p.days[day] ?? 0) + run.ms }, lessons: { ...p.lessons } };
  if (kind === 'game') { n.games++; return n; }
  n.right += run.right; n.wrong += run.wrong; n.typedMs += run.ms;
  const accuracy = accuracyOf(run);
  if (kind === 'test') {
    n.tests++;
    if (accuracy >= 80) n.bestWpm = Math.max(n.bestWpm, wpmOf(run.right, run.ms));
    n.bestAccuracy = Math.max(n.bestAccuracy, accuracy);
  } else if (lesson) { const had = n.lessons[lesson] ?? 0, now = Math.max(had, starsFor(accuracy)); n.lessons[lesson] = now; n.xp += (now - had) * 50; }
  return n;
}
export function record(kind: 'lesson' | 'test' | 'game', run: Run, lesson = ''): Progress {
  const p = addRun(loadProgress(), kind, { right: run.right, wrong: run.wrong, ms: Math.round(run.ms) }, lesson); storeProgress(p); return p;
}

export const RANKS = ['Trainee', 'Pilot', 'Navigator', 'Captain', 'Commander'];
export const LEVELS = RANKS.length * 5;
/** XP needed to reach a level: 400, 900, 1500, 2200 and so on. */
export const xpFor = (level: number) => level <= 1 ? 0 : 50 * (level - 1) * (level + 6);
export function levelOf(xp: number) {
  let level = 1; while (level < LEVELS && xp >= xpFor(level + 1)) level++;
  const from = xpFor(level), to = xpFor(level + 1), done = level === LEVELS;
  return { level, rank: RANKS[Math.floor((level - 1) / 5)], step: ((level - 1) % 5) + 1, share: done ? 1 : (xp - from) / (to - from), left: done ? 0 : to - xp };
}
/** The longest run of days in a row with at least one minute of typing, and the run that is still going. */
export function streaks(days: Record<string, number>, today = dayId()) {
  const list = Object.keys(days).filter(d => days[d] >= 60000).sort(), num = (d: string) => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5);
  let best = 0, run = 0, last = NaN;
  for (const d of list) { run = num(d) === last + 1 ? run + 1 : 1; last = num(d); best = Math.max(best, run); }
  return { best, now: num(today) - last <= 1 ? run : 0 };
}
export const clock = (ms: number) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = (n: number) => String(n).padStart(2, '0'); return h ? `${h}:${two(m)}:${two(s % 60)}` : `${two(m)}:${two(s % 60)}`; };

export interface Badges { id: string; name: string; about: string; unit: string; value: number; steps: number[]; label(n: number): string }
/** Every group of badges. A badge is earned when the value reaches its step. */
export function badges(p: Progress, lessonCount: number): Badges[] {
  const plain = (n: number) => n.toLocaleString('en-IN'), hours = (n: number) => n < 60 ? `${n} min` : `${n / 60} hr`;
  return [
    { id: 'levels', name: 'Levels', about: 'Every correct key is 1 XP. Each new lesson star is 50 XP.', unit: 'level', value: levelOf(p.xp).level, steps: Array.from({ length: LEVELS - 1 }, (_, i) => i + 2), label: n => `${RANKS[Math.floor((n - 1) / 5)]} ${((n - 1) % 5) + 1}` },
    { id: 'speed', name: 'Typing speed', about: 'Your best typing test with at least 80% accuracy.', unit: 'WPM', value: p.bestWpm, steps: [10, 15, 20, 25, 30, 35, 40, 50, 60, 70, 80, 100], label: n => `${n} WPM` },
    { id: 'accuracy', name: 'Accuracy', about: 'Your best accuracy in a typing test.', unit: '%', value: p.bestAccuracy, steps: [80, 85, 90, 93, 95, 97, 98, 99, 100], label: n => `${n}%` },
    { id: 'tests', name: 'Typing tests', about: 'Typing tests that you finished.', unit: 'tests', value: p.tests, steps: [1, 3, 5, 10, 25, 50, 100, 200], label: plain },
    { id: 'lessons', name: 'Lessons', about: 'Lessons that you finished, in any language.', unit: 'lessons', value: Object.keys(p.lessons).length, steps: [1, 5, 10, 20, 30, 50, 75].filter(n => n < lessonCount).concat(lessonCount), label: plain },
    { id: 'time', name: 'Typing time', about: 'Time in lessons, tests and games together.', unit: 'min', value: Math.floor(p.ms / 60000), steps: [5, 15, 30, 60, 120, 300, 600, 1200, 3000], label: hours },
    { id: 'keys', name: 'Keys typed', about: 'Correct key presses everywhere on SkillType.', unit: 'keys', value: p.keys, steps: [100, 500, 1000, 5000, 10000, 25000, 50000, 100000, 250000], label: plain },
    { id: 'games', name: 'Games played', about: 'Finished rounds of Cosmic Keys, Typing Fighter and Word Express.', unit: 'games', value: p.games, steps: [1, 5, 10, 25, 50, 100, 250, 500], label: plain },
    { id: 'streak', name: 'Daily streak', about: 'Days in a row with at least one minute of typing.', unit: 'days', value: streaks(p.days).best, steps: [2, 3, 5, 7, 14, 30, 60, 100], label: n => `${n} days` },
  ];
}
