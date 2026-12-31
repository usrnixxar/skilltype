// Remembers which game a player wanted before logging in. It lasts for this tab only, also through Google login.
const KEY = 'skilltype_next_game';
export const FIGHTER_PATH = '/fighter/';

export function setNextGame(path: string | null): void {
  try { if (path) sessionStorage.setItem(KEY, path); else sessionStorage.removeItem(KEY); } catch { /* storage blocked: the player starts at Cosmic Keys */ }
}
/** Only our own Typing Fighter page, with an optional room invite, is ever opened. */
export function takeNextGame(): string | null {
  try {
    const path = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return path && /^\/fighter\/(\?room=[A-Z0-9]{5})?$/.test(path) ? path : null;
  } catch { return null; }
}
