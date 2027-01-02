/** Events and Logout in the menu of the reading pages are done by the home page. The wish is kept for one page change. */
export type MenuAction = 'events' | 'logout';
const KEY = 'skilltype_menu_action';
export function askHome(action: MenuAction): void { try { sessionStorage.setItem(KEY, action); } catch { /* the home page opens without it */ } }
export function takeMenuAction(): MenuAction | null {
  try { const a = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); return a === 'events' || a === 'logout' ? a : null; } catch { return null; }
}
