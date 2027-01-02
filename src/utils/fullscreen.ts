import { isHandheld } from './device';

// Phones only: turning the phone sideways hides the browser bars, turning it back shows them again.
const sideways = () => (screen.orientation ? screen.orientation.type.startsWith('landscape') : window.innerWidth > window.innerHeight);

export function fullscreenWhenSideways(): void {
  const page = document.documentElement;
  if (!isHandheld() || !page.requestFullscreen) return; // iPhone browsers do not offer full screen to web pages.
  // True until this turn of the phone has been answered, so a player who leaves full screen is not forced back.
  let wanted = sideways();
  const enter = () => {
    if (!wanted || document.fullscreenElement) return;
    page.requestFullscreen({ navigationUI: 'hide' }).then(() => { wanted = false; }, () => { /* the next touch tries again */ });
  };
  const turned = () => {
    wanted = sideways();
    if (wanted) enter(); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  // Browsers accept a request made in this event. Where they do not, the first touch after the turn does it.
  if (screen.orientation) screen.orientation.addEventListener('change', turned); else window.addEventListener('orientationchange', turned);
  window.addEventListener('pointerup', enter);
}
