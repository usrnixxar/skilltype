/** Events, Settings and Logout in the menu of the reading pages are done by the home page. The wish is kept for one page change. */
export type MenuAction = 'events' | 'settings' | 'logout';
const KEY = 'skilltype_menu_action';
export function askHome(action: MenuAction): void { try { sessionStorage.setItem(KEY, action); } catch { /* the home page opens without it */ } }
export function takeMenuAction(): MenuAction | null {
  try { const a = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); return a === 'events' || a === 'settings' || a === 'logout' ? a : null; } catch { return null; }
}
/** After closing the window the player is back on the page where the menu was opened. */
export function backToAskingPage(): void {
  try { const from = new URL(document.referrer); if (from.origin === location.origin && from.pathname !== '/' && history.length > 1) history.back(); } catch { /* there is no such page */ }
}
