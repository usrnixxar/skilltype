import { isHandheld } from '../utils/device';
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { fighterSvg, portraitSvg, svgUrl, type Look } from './art/fighter';
import { Stage, type Mood } from './art/stage';
import { play } from './audio';

export function Btn({ children, onClick, kind = '', disabled, label, autoFocus }: { children: ReactNode; onClick(): void; kind?: string; disabled?: boolean; label?: string; autoFocus?: boolean }) {
  return <button type="button" autoFocus={autoFocus} className={`btn ${kind}`} disabled={disabled} aria-label={label} title={label} onClick={() => { play.click(); onClick(); }}>{children}</button>;
}
export const Fighter = ({ look, className = '' }: { look: Look; className?: string }) => { const src = useMemo(() => svgUrl(fighterSvg(look)), [look]); return <img className={className} src={src} alt="" draggable={false} />; };
export const Portrait = ({ look, robot }: { look: Look; robot?: boolean }) => { const src = useMemo(() => svgUrl(portraitSvg(look)), [look]); return <img className={`portrait${robot ? ' robot' : ''}`} src={src} alt="" draggable={false} />; };

/** The name of the game: TYPING on keyboard keys, FIGHTER in heavy letters. `shown` letters are visible. */
export function Logo({ shown = 13, as: Tag = 'h1' }: { shown?: number; as?: 'h1' | 'div' }) {
  return <Tag className="logo" aria-label="Typing Fighter">
    <span className="keys" aria-hidden="true">{[...'TYPING'].map((c, i) => <b key={i} className={i < shown ? 'in' : ''}>{c}</b>)}</span>
    <span className="big" aria-hidden="true">{[...'FIGHTER'].map((c, i) => <b key={i} className={i + 6 < shown ? 'in' : ''}>{c}</b>)}</span>
  </Tag>;
}

const PATHS: Record<string, string> = {
  keyboard: 'M3 6.5h18v11H3zM7 10.2v.1M10.300 10.200v.1M13.700 10.200v.1M17 10.200v.1M8 14h8', nokeyboard: 'M3 6.500h18v11H3zM7 10.200v.1M17 10.200v.1M8 14h8M4 21L20 3',
  back: 'M15 5l-7 7 7 7', home: 'M4 11.5L12 4.5l8 7M6.5 10v9.500h11V10', gear: 'M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100',
  sound: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11', mute: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5',
  help: 'M9 9.200a3 3 0 1 1 4.200 2.700c-.8.400-1.200 1-1.200 2M12 17.500v.1', pause: 'M8.500 5.500v13M15.500 5.500v13', lock: 'M7 11V8a5 5 0 0 1 10 0v3M5.500 11h13v9h-13z', copy: 'M9 9h10v11H9zM5 15V4h10', cup: 'M8 4h8v6a4 4 0 0 1-8 0zM8 5.500H4.500V7A3.500 3.500 0 0 0 8 10.500M16 5.500h3.500V7a3.500 3.500 0 0 1-3.500 3.500M12 14v3.500M8.500 20h7', person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6',
};
export const Icon = ({ name }: { name: keyof typeof PATHS | string }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** Runs a Stage on a canvas for as long as the component is on screen. */
export function useStage(canvas: RefObject<HTMLCanvasElement>, mood: Mood, setup: (s: Stage) => void, tick: (s: Stage, dt: number) => void) {
  const stage = useRef<Stage | null>(null), fn = useRef(tick);
  fn.current = tick;
  useEffect(() => {
    const el = canvas.current!, s = (stage.current = new Stage(el, mood));
    setup(s);
    let raf = 0, last = performance.now();
    const loop = (now: number) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; fn.current(s, dt); s.frame(dt); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const ro = new ResizeObserver(() => s.resize());
    ro.observe(el);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); stage.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return stage;
}

export const isTouch = isHandheld;
/** Letters from a real keyboard, or from the phone keyboard through a hidden box. `soft` off keeps the phone keyboard closed. */
export function useTyping(onLetter: (c: string) => void, active: boolean, soft: boolean, onEscape: () => void, onSpace?: () => void) {
  const box = useRef<HTMLInputElement>(null), cb = useRef(onLetter), esc = useRef(onEscape), space = useRef(onSpace), was = useRef('');
  cb.current = onLetter; esc.current = onEscape; space.current = onSpace;
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); esc.current(); return; }
      if (!active || e.target === box.current || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (/^[a-z]$/i.test(e.key)) { e.preventDefault(); cb.current(e.key.toLowerCase()); } else if (e.key === ' ') { e.preventDefault(); space.current?.(); } else if (e.key === "'" || e.key === '/') e.preventDefault();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [active]);
  useEffect(() => {
    if (!soft) box.current?.blur(); else if (active && isTouch()) box.current?.focus({ preventScroll: true });
  }, [active, soft]);
  const input = <input ref={box} className="ghost-input" aria-label="Type here" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="done"
    onInput={e => {
      const el = e.currentTarget, now = el.value;
      // The box is emptied after every letter, so the phone keyboard never joins the words into one long suggestion.
      // A keyboard that has not noticed yet sends the earlier letters again: only what follows them is new.
      const fresh = was.current && now.length > was.current.length && now.startsWith(was.current) ? now.slice(was.current.length) : now;
      was.current = now; el.value = '';
      if (active) for (const c of fresh.toLowerCase()) if (/[a-z]/.test(c)) cb.current(c); else if (c === ' ') space.current?.();
    }} />;
  return { input, focus: () => { if (soft && isTouch()) box.current?.focus({ preventScroll: true }); } };
}

/** Phones: closes the on-screen keyboard for players with a real one, and opens it again. */
export const KeysButton = ({ on, set }: { on: boolean; set(on: boolean): void }) => !isTouch() ? null
  : <button type="button" className="keysbtn" aria-pressed={on} aria-label="On-screen keyboard" title="On-screen keyboard" onPointerDown={e => e.preventDefault()} onPointerUp={e => e.stopPropagation()} onClick={() => set(!on)}><Icon name={on ? 'keyboard' : 'nokeyboard'} /></button>;
