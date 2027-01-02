import { CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// The styles are in src/loader.html, which vite.config.ts puts in both pages, so the animation is there before this script is.

/** How long a page change stays covered, so the animation is seen and never just flashes. */
export const PAGE_CHANGE_MS = 800;
const COVERED_MS = 180, FADE_MS = 220;

interface LoadingProps {
  label: string;
  /** `late` skips it for quick answers; `page` fades in for a page change; `now` is there at once. */
  show?: 'late' | 'page' | 'now';
  leaving?: boolean;
}

/** Covers the page while the player waits. */
export function LoadingScreen({ label, show = 'late', leaving = false }: LoadingProps) {
  return createPortal(
    <div className={`st-load is-${show}${leaving ? ' is-leaving' : ''}`} role="status">
      <div className="st-keys" aria-hidden="true">{[...'SKILLENCE'].map((letter, i) => <i key={i} style={{ '--i': i } as CSSProperties}>{letter}</i>)}</div>
      <p>{label}</p>
      <small aria-hidden="true">Slow network. Still working…</small>
    </div>, document.body);
}

export const Spinner = () => <span className="st-spin" aria-hidden="true" />;

/** The loading screen between two pages: `cover` shows it, runs the change behind it, and fades out when the change is done. */
export function usePageChange() {
  const [state, setState] = useState<{ label: string; leaving: boolean } | null>(null);
  const timers = useRef<number[]>([]);
  const later = (run: () => void, ms: number) => { timers.current.push(window.setTimeout(run, ms)); };
  const stop = () => { timers.current.forEach(id => window.clearTimeout(id)); timers.current = []; };
  useEffect(() => stop, []);
  const cover = useCallback((label: string, change?: () => void | Promise<unknown>) => {
    stop();
    setState({ label, leaving: false });
    const until = performance.now() + PAGE_CHANGE_MS;
    const leave = () => later(() => {
      setState(s => s && { ...s, leaving: true });
      later(() => setState(null), FADE_MS);
    }, Math.max(0, until - performance.now()));
    if (!change) { leave(); return; }
    later(() => { void Promise.resolve(change()).finally(leave); }, COVERED_MS);
  }, []);
  return { cover, screen: state && <LoadingScreen label={state.label} show="page" leaving={state.leaving} /> };
}

/** Opens another page of the site after the animation has been seen. The new page starts with the same animation. */
export function leaveFor(path: string): void {
  window.setTimeout(() => window.location.assign(path), PAGE_CHANGE_MS - 200);
}
