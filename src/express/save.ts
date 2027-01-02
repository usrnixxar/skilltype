import type { Speed } from './game';
import type { Layout } from './keys';
import type { Lang } from './words';

export interface Save { lang: Lang; hindi: Layout; help: boolean; speed: Speed; large: boolean; sfx: number; music: number; pad: boolean; reached: Record<Lang, number>; best: Record<Lang, number> }
const EMPTY: Save = { lang: 'en', hindi: 'kruti', help: true, speed: 'normal', large: false, sfx: 70, music: 35, pad: true, reached: { en: 1, hi: 1, ur: 1 }, best: { en: 0, hi: 0, ur: 0 } };
// Kept per account, so two students on one computer do not share progress.
const key = (id: string) => `word-express:${id}`;
export function loadSave(id: string): Save {
  try { const s = JSON.parse(localStorage.getItem(key(id)) || '{}'); return { ...EMPTY, ...s, reached: { ...EMPTY.reached, ...s.reached }, best: { ...EMPTY.best, ...s.best } }; } catch { return EMPTY; }
}
export function storeSave(id: string, s: Save) { try { localStorage.setItem(key(id), JSON.stringify(s)); } catch { /* private mode: play on without saving */ } }
