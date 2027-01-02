import type { PlayerProfile } from './playerProfile';

export type SessionEnd = 'replaced' | 'expired';

const KEY = 'skilltype_session_end';
const SESSION_LENGTH_MS = 30 * 24 * 60 * 60 * 1000;

/** The server only says that a login is no longer valid. It lasts 30 days, so an earlier end means a newer login replaced it. */
export function sessionEndReason(profile: PlayerProfile | null, now = Date.now()): SessionEnd {
  return profile?.loginAt && now - profile.loginAt >= SESSION_LENGTH_MS ? 'expired' : 'replaced';
}

/** Typing Fighter is its own page: it leaves the reason here for the home page to show. */
export function leaveSessionEnd(reason: SessionEnd): void {
  try { sessionStorage.setItem(KEY, reason); } catch { /* the player still reaches the login page */ }
}

export function readSessionEnd(): SessionEnd | null {
  try { const reason = sessionStorage.getItem(KEY); return reason === 'replaced' || reason === 'expired' ? reason : null; } catch { return null; }
}

export function clearSessionEnd(): void {
  try { sessionStorage.removeItem(KEY); } catch { /* nothing was stored */ }
}
