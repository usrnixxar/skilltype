const KEY = 'skilltype_events_seen';

/** One visit is one browser tab: a refresh keeps the flag, opening the website again clears it. */
export function eventsSeenThisVisit(): boolean {
  try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function markEventsSeen(): void {
  try { sessionStorage.setItem(KEY, '1'); } catch { /* Storage is blocked: the popup may show again. */ }
}
