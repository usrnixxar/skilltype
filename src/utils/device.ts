/**
 * A phone or tablet without a keyboard of its own. Many laptops have a touch screen too, and Windows then
 * reports touch as the main pointer, so touch alone is not enough: they also have a mouse or touchpad and a larger screen.
 */
export function isHandheld(): boolean {
  if (!matchMedia('(pointer: coarse)').matches) return false;
  if (Math.min(screen.width, screen.height) < 600) return true;
  return !/Windows NT|CrOS|X11/.test(navigator.userAgent) && !matchMedia('(any-pointer: fine)').matches;
}
