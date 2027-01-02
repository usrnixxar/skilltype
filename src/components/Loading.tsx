import { createPortal } from 'react-dom';

// The styles are in src/loader.html, which vite.config.ts puts in both pages, so the animation is there before this script is.

/** Covers the page while the player waits. `late` skips it for quick answers; `clear` keeps the page visible behind it. */
export function LoadingScreen({ label, late = true, clear = false }: { label: string; late?: boolean; clear?: boolean }) {
  return createPortal(
    <div className={`st-load${late ? ' is-late' : ''}${clear ? ' is-clear' : ''}`} role="status">
      <div className="st-keys" aria-hidden="true"><i>T</i><i>Y</i><i>P</i><i>E</i></div>
      <p>{label}</p>
      <small aria-hidden="true">Slow network. Still working…</small>
    </div>, document.body);
}

export const Spinner = () => <span className="st-spin" aria-hidden="true" />;
