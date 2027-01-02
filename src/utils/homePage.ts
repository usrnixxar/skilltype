// Cosmic Keys and the home page share one address. The history entry says which one is open,
// so Back returns to the home page and a refresh stays where the player was.
const GAME = 'cosmic-keys';

export function isGameEntry(): boolean {
  return typeof window !== 'undefined' && window.history.state?.skilltype === GAME;
}
export function openGameEntry(): void {
  if (!isGameEntry()) window.history.pushState({ skilltype: GAME }, '');
}
/** After a logout the same entry becomes the home page. */
export function resetToHomeEntry(): void {
  if (isGameEntry()) window.history.replaceState(null, '');
}
