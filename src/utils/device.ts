/**
 * A phone or tablet without a keyboard of its own. Many laptops have a touch screen too, and Windows then
 * reports touch as the main pointer, so touch alone is not enough: they also have a mouse or touchpad and a larger screen.
 */
export function isHandheld(): boolean {
  if (!matchMedia('(pointer: coarse)').matches) return false;
  if (/Windows NT|CrOS/.test(navigator.userAgent)) return false;
  return Math.min(screen.width, screen.height) < 600 || !matchMedia('(any-pointer: fine)').matches;
}
