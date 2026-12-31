import { useEffect, useState } from 'react';

/** Keep in sync with the "Mobile game layout" media query in index.css. */
export const MOBILE_LAYOUT_QUERY = '(max-width: 900px), (pointer: coarse) and (max-width: 1180px)';

/**
 * Tracks the phone layout and publishes the area left above the on-screen
 * keyboard as CSS variables, so the game is never hidden behind the keyboard.
 */
export function useMobileLayout(): boolean {
  const [isMobileLayout, setIsMobileLayout] = useState(() => window.matchMedia(MOBILE_LAYOUT_QUERY).matches);

  useEffect(() => {
    const query = window.matchMedia(MOBILE_LAYOUT_QUERY);
    const onChange = () => setIsMobileLayout(query.matches);
    onChange();
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!isMobileLayout || !viewport) return;
    const root = document.documentElement;
    const update = () => {
      root.style.setProperty('--visible-height', `${viewport.height}px`);
      root.style.setProperty('--visible-top', `${viewport.offsetTop}px`);
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      root.style.removeProperty('--visible-height');
      root.style.removeProperty('--visible-top');
    };
  }, [isMobileLayout]);

  return isMobileLayout;
}
