// Remembers a Typing Fighter room invite through the login. Every other login ends on the home page. It lasts for this tab only, also through Google login.
const KEY = 'skilltype_next_game';
export const FIGHTER_PATH = '/fighter/';
export const EXPRESS_PATH = '/express/';

export function setNextGame(path: string | null): void {
  try { if (path) sessionStorage.setItem(KEY, path); else sessionStorage.removeItem(KEY); } catch { /* storage blocked: the player stays on the home page */ }
}
/** Only our own Typing Fighter page, with a room invite, is ever opened. */
export function takeNextGame(): string | null {
  try {
    const path = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return path && /^\/fighter\/\?room=\d{5}$/.test(path) ? path : null;
  } catch { return null; }
}
