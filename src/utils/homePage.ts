// Cosmic Keys and the home page share one address. The history entry says which one is open,
// so Back returns to the home page and a refresh stays where the player was.
const GAME = 'cosmic-keys';

export function isGameEntry(): boolean {
  return typeof window !== 'undefined' && window.history.state?.skilltype === GAME;
}
/** `/?play=cosmic` on our own pages opens the game directly. There is no home page behind it. */
export function startsInGame(): boolean {
  if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('play') === 'cosmic') window.history.replaceState({ skilltype: GAME, direct: true }, '', window.location.pathname);
  return isGameEntry();
}
export function openGameEntry(): void {
  if (!isGameEntry()) window.history.pushState({ skilltype: GAME }, '');
}
/** True when Back from the game leads to our home page. */
export function homeIsBehind(): boolean {
  return isGameEntry() && !window.history.state.direct;
}
/** After a logout the same entry becomes the home page. */
export function resetToHomeEntry(): void {
  if (isGameEntry()) window.history.replaceState(null, '');
}
