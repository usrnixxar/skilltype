import { record as addGame } from '../utils/progress';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { leaveFor, LoadingScreen } from '../components/Loading';
import { isHandheld } from '../utils/device';
import type { PlayerProfile } from '../utils/playerProfile';
import { play, setMusic, setVolumes, wakeAudio } from './audio';
import { Journey, LIVES, WORDS_PER_STATION } from './game';
import { LAYOUTS, PAD, type Layout } from './keys';
import { loadSave, storeSave, type Save } from './save';
import { Scene } from './Scene';
import { LAST_STATION, STATIONS, TEXT, type Lang } from './words';

const LANGS: { id: Lang; letter: string; name: string; note: string }[] = [
  { id: 'en', letter: 'A', name: 'English', note: '' }, { id: 'hi', letter: 'अ', name: 'हिन्दी', note: 'Hindi' }, { id: 'ur', letter: 'ب', name: 'اردو', note: 'Urdu' },
];
const touch = isHandheld;
const dir = (l: Lang) => (l === 'ur' ? 'rtl' : undefined);
type Set = (s: Partial<Save>) => void;

const Icon = ({ d, width = 3.4 }: { d: string; width?: number }) => <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const BACK = 'M15 5l-7 7 7 7', PAUSE = 'M8 5v14M16 5v14', GEAR = 'M5 7h6M17 7h2M5 17h2M13 17h6M14 4.500v5M10 14.500v5';
const Heart = ({ on }: { on: boolean }) => <svg className={on ? 'heart' : 'heart off'} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z" /></svg>;

function Choices<T extends string | boolean>({ label, items, value, onPick }: { label: string; items: [T, string, Lang?][]; value: T; onPick(v: T): void }) {
  return <div className="choices" role="group" aria-label={label}>{items.map(([v, name, l]) => <button key={name} type="button" lang={l} aria-pressed={v === value} onClick={() => { play.click(); onPick(v); }}>{name}</button>)}</div>;
}
const layoutChoices = (l: Lang) => LAYOUTS[l].map(([id, name]): [Layout, string] => [id, name]);

/** `?lang=hi` from our own pages opens that language. */
const asked = LANGS.find(x => x.id === new URLSearchParams(location.search).get('lang'))?.id;

/** `demo` is a visitor without a login: the first station in every language. */
export default function App({ account, demo = false }: { account: PlayerProfile; demo?: boolean }) {
  const [save, setSave] = useState<Save>(() => ({ ...loadSave(account.id), ...(asked && { lang: asked }) })), [station, setStation] = useState<number | null>(null), [leaving, setLeaving] = useState(false);
  const set: Set = useCallback(s => setSave(o => { const n = { ...o, ...s }; storeSave(account.id, n); return n; }), [account.id]);
  useEffect(() => setVolumes(save.sfx, save.music), [save.sfx, save.music]);
  useEffect(() => { const wake = () => wakeAudio(); window.addEventListener('pointerdown', wake); window.addEventListener('keydown', wake); return () => { window.removeEventListener('pointerdown', wake); window.removeEventListener('keydown', wake); }; }, []);
  const ended = useCallback((lang: Lang, at: number, arrived: boolean, score: number) => setSave(o => {
    const n = demo ? o : { ...o, reached: { ...o.reached, [lang]: Math.max(o.reached[lang], arrived ? Math.min(LAST_STATION, at + 1) : at) }, best: { ...o.best, [lang]: Math.max(o.best[lang], score) } };
    storeSave(account.id, n); return n;
  }), [account.id, demo]);
  const toLogin = () => { setLeaving(true); leaveFor('/?login=express'); };
  return <div className="app">
    {station === null
      ? <Pick save={save} set={set} onStart={n => { play.start(); setStation(n); }} onHome={() => { setLeaving(true); leaveFor('/'); }} />
      : <Play save={save} set={set} first={station} onLogin={demo ? toLogin : undefined} onEnd={ended} onMenu={() => setStation(null)} />}
    {leaving && <LoadingScreen label="Opening SkillType…" show="page" />}
  </div>;
}

/** Choose a language, then the keyboard and the station. */
function Pick({ save, set, onStart, onHome }: { save: Save; set: Set; onStart(station: number): void; onHome(): void }) {
  const l = save.lang, reached = save.reached[l], [at, setAt] = useState(reached), pad = touch() && save.pad, [settings, setSettings] = useState(false);
  useEffect(() => setAt(save.reached[l]), [l, save.reached]);
  return <div className="pick"><Scene key={l} lang={l} /><div className="pick-shade" />
      <header className="pick-top"><button type="button" className="square" onClick={onHome} aria-label="SkillType home page"><Icon d={BACK} /></button><strong>Word Express</strong><button type="button" className="square" onClick={() => setSettings(true)} aria-label="Settings"><Icon d={GEAR} width={2.6} /></button></header>
      <section className="pick-card" aria-labelledby="pick-title"><h1 id="pick-title">Choose your language</h1>
        <div className="langs" role="group" aria-label="Language">{LANGS.map(x => <button key={x.id} type="button" className={`lang ${x.id}`} aria-pressed={x.id === l} onClick={() => { play.click(); set({ lang: x.id }); }}>
          <span className="tile" lang={x.id} aria-hidden="true"><span>{x.letter}</span></span><strong lang={x.id}>{x.name}</strong>{x.note && <small>{x.note}</small>}<span className="dot" aria-hidden="true" /></button>)}</div>
      </section>
      <div className="pick-bar">
        <div><span className="tag" id="station-label">Station</span><div className="stepper" role="group" aria-labelledby="station-label"><button type="button" aria-label="Earlier station" disabled={at <= 1} onClick={() => setAt(at - 1)}><Icon d={BACK} /></button><span><b>{at}</b><small lang={l} dir={dir(l)}>{STATIONS[l][at - 1]}</small></span><button type="button" aria-label="Later station" disabled={at >= reached} onClick={() => setAt(at + 1)}><Icon d="M9 5l7 7-7 7" /></button></div></div>
        {!pad && <div><span className="tag">Keyboard</span><Choices label="Keyboard" items={layoutChoices(l)} value={l === 'hi' ? save.hindi : LAYOUTS[l][0][0]} onPick={v => { if (l === 'hi') set({ hindi: v }); }} /></div>}
        <button type="button" className="go" lang={l} dir={dir(l)} onClick={() => onStart(at)}>{TEXT[l].start}</button>
      </div>
    {settings && <Settings save={save} set={set} onClose={() => setSettings(false)} />}
  </div>;
}

function Play({ save, set, first, onLogin, onEnd, onMenu }: { save: Save; set: Set; first: number; onLogin?(): void; onEnd(l: Lang, station: number, arrived: boolean, score: number): void; onMenu(): void }) {
  const l = save.lang, pad = touch() && save.pad, layout: Layout = pad ? 'pad' : l === 'hi' ? save.hindi : LAYOUTS[l][0][0], t = TEXT[l];
  const [station, setStation] = useState(first), [run, setRun] = useState(0), [pause, setPause] = useState(false), [, draw] = useState(0), [shake, setShake] = useState(0), best = useRef(save.best[l]), record = useRef(false);
  const end = useRef(onEnd); end.current = onEnd;
  // A new language, keyboard, level or station starts the station again.
  const game = useMemo(() => {
    const g: Journey = new Journey(l, station, layout, save.speed, e => {
      play[e === 'blast' ? 'letter' : e](); if (e === 'wrong') setShake(x => x + 1);
      if (e === 'arrived' || e === 'stopped') { addGame('game', { right: g.right, wrong: g.wrong, ms: g.time * 1000 }); record.current = g.score > best.current; best.current = Math.max(best.current, g.score); end.current(l, station, e === 'arrived', g.score); }
      draw(x => x + 1);
    });
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [l, station, layout, save.speed, run]);
  const [result, setResult] = useState(false);
  useEffect(() => { setResult(false); if (!game.over) return; const id = window.setTimeout(() => setResult(true), game.state === 'arrived' ? 1500 : 500); return () => window.clearTimeout(id); }, [game, game.over, game.state]);
  const live = !pause && !game.over;
  useEffect(() => { setMusic(!pause && !result); return () => setMusic(false); }, [pause, result]);
  useEffect(() => { const id = window.setInterval(() => draw(x => x + 1), 300); return () => window.clearInterval(id); }, []);
  useEffect(() => { const h = () => { if (document.hidden) setPause(true); }; document.addEventListener('visibilitychange', h); return () => document.removeEventListener('visibilitychange', h); }, []);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); if (!game.over) setPause(p => !p); return; }
      if (!live || e.ctrlKey || e.metaKey || e.altKey && !e.getModifierState('AltGraph') || e.repeat || [...e.key].length !== 1) return;
      e.preventDefault(); if (e.key !== ' ') game.key(e.key);
    };
    window.addEventListener('keydown', down); return () => window.removeEventListener('keydown', down);
  }, [live, game]);
  const again = () => { setRun(r => r + 1); setPause(false); }, arrived = game.state === 'arrived', left = WORDS_PER_STATION - game.index - (arrived ? 1 : 0), now = game.stroke;
  const part = now ? now.part : game.word.parts.length, started = now && game.done > 0 && game.word.strokes[game.done - 1].part === now.part;
  return <div className={`play${pad ? ' with-pad' : ''}`} lang={l}>
    <div className="stage"><Scene key={l} lang={l} journey={game} moving={!pause} />
      <header className="hud" dir={dir(l)}>
        <div className="box trip"><strong>{t.station} {station}<span className="place">: {STATIONS[l][station - 1]}</span></strong><span className="track"><i style={{ width: `${(100 * (WORDS_PER_STATION - left)) / WORDS_PER_STATION}%` }} /></span><span className="left">{t.left(left)}</span></div>
        <div className="box hearts" role="img" aria-label={`${game.lives} of ${LIVES} lives left`}>{Array.from({ length: LIVES }, (_, i) => <Heart key={i} on={i < game.lives} />)}</div>
        <div className="box stat"><b dir="ltr">{game.wpm} WPM</b><small>{t.speed}</small></div><div className="box stat acc"><b dir="ltr">{game.accuracy}%</b><small>{t.accuracy}</small></div>
        <button type="button" className="square" onClick={() => setPause(true)} aria-label="Pause and settings"><Icon d={PAUSE} width={4.6} /></button>
      </header>
      {!game.over && <div className={`sign${save.large ? ' large' : ''}${game.state === 'crash' ? ' late' : ''}`}><div key={shake} className={shake ? 'board miss' : 'board'} dir={dir(l)}><span>{game.word.parts.map((p, i) => <span key={i} className={i < part ? 'hit' : i === part ? (started ? 'now begun' : 'now') : ''}>{p}</span>)}</span></div>
        {game.index === 0 && game.done === 0 && <p className="hint" dir={dir(l)}>{t.hint}</p>}</div>}
      {save.help && !pad && !game.over && <div className="caps" dir={dir(l)} aria-hidden="true">{game.word.strokes.map((s, i) => <span key={i} className={i < game.done ? 'cap done' : i === game.done ? 'cap next' : 'cap'}>{l === 'en' ? <b className="latin">{s.key.toUpperCase()}</b> : <><b><span>{s.glyph}</span></b><small lang="en">{s.key}</small></>}</span>)}</div>}
    </div>
    {pad && <Pad lang={l} next={save.help && live ? now?.key : undefined} onKey={k => { if (live) game.key(k); }} />}
    {pause && <Settings save={save} set={set} onClose={() => setPause(false)} onMenu={onMenu} />}
    {result && <Panel label={arrived ? t.arrived : t.stopped} dir={dir(l)}>
      <h2>{arrived ? (station === LAST_STATION ? t.all : t.arrived) : t.stopped}</h2><p className="place-line">{t.station} {station}: {STATIONS[l][station - 1]}</p>
      <dl className="figures"><div><dt>{t.score}</dt><dd>{game.score.toLocaleString('en-IN')}</dd></div><div><dt>{t.speed}</dt><dd dir="ltr">{game.wpm} WPM</dd></div><div><dt>{t.accuracy}</dt><dd dir="ltr">{game.accuracy}%</dd></div></dl>
      {record.current && !onLogin && <p className="record">{t.best}</p>}
      <div className="panel-row">{arrived && onLogin ? <button type="button" className="go" autoFocus onClick={onLogin}>{t.login}</button> : arrived && station < LAST_STATION ? <button type="button" className="go" autoFocus onClick={() => setStation(station + 1)}>{t.next}</button> : <button type="button" className="go" autoFocus onClick={again}>{t.again}</button>}<button type="button" className="go plain" onClick={onMenu}>{t.menu}</button></div>
    </Panel>}
  </div>;
}

/** The letters of the chosen language, so a phone needs no Hindi or Urdu keyboard of its own. */
function Pad({ lang, next, onKey }: { lang: Lang; next?: string; onKey(k: string): void }) {
  return <div className="pad" dir={dir(lang)} role="group" aria-label="Letters">{PAD[lang].map(row => <div key={row}>{[...row].map(c => <button key={c} type="button" className={c === next ? 'next' : ''} onPointerDown={e => { e.preventDefault(); onKey(c); }} onClick={e => { if (e.detail === 0) onKey(c); }}><span>{/[\u093e-\u094d\u0902]/.test(c) ? `◌${c}` : c}</span></button>)}</div>)}</div>;
}

function Panel({ label, children, dir: d, wide, onEscape }: { label: string; children: ReactNode; dir?: string; wide?: boolean; onEscape?(): void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const from = document.activeElement as HTMLElement | null; if (!box.current?.contains(from)) box.current?.focus({ preventScroll: true }); return () => from?.focus?.(); }, []);
  return <div className="veil"><div ref={box} className={`panel${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} dir={d}
    onKeyDown={e => {
      if (e.key === 'Escape' && onEscape) { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); onEscape(); return; }
      if (e.key !== 'Tab') return;
      const all = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled),input')], a = document.activeElement;
      if (e.shiftKey ? a === all[0] || a === box.current : a === all[all.length - 1]) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0]?.focus(); }
    }}>{children}</div></div>;
}

function Settings({ save, set, onClose, onMenu }: { save: Save; set: Set; onClose(): void; onMenu?(): void }) {
  const l = save.lang, row = (name: string, note: string, control: ReactNode) => <div className="setting"><div><strong>{name}</strong>{note && <small>{note}</small>}</div>{control}</div>;
  const slide = (name: string, k: 'sfx' | 'music') => <input type="range" aria-label={name} min={0} max={100} step={5} value={save[k]} onChange={e => set({ [k]: +e.target.value })} onPointerUp={() => { if (k === 'sfx') play.bell(); }} />;
  return <Panel label="Settings" wide onEscape={onClose}><h2>Settings</h2>
    {row('Language', onMenu ? 'A change starts the station again' : 'Words and game text', <Choices label="Language" items={LANGS.map((x): [Lang, string, Lang] => [x.id, x.name, x.id])} value={l} onPick={lang => set({ lang })} />)}
    {touch() && row('On-screen keys', 'Turn off when a real keyboard is connected', <Choices label="On-screen keys" items={[[true, 'On'], [false, 'Off']]} value={save.pad} onPick={pad => set({ pad })} />)}
    {!(touch() && save.pad) && row('Keyboard', l === 'hi' ? 'Hindi key layout' : l === 'ur' ? 'Urdu key layout' : 'English key layout', <Choices label="Keyboard" items={layoutChoices(l)} value={l === 'hi' ? save.hindi : LAYOUTS[l][0][0]} onPick={v => { if (l === 'hi') set({ hindi: v }); }} />)}
    {row('Key help', 'Shows which key to press', <Choices label="Key help" items={[[true, 'On'], [false, 'Off']]} value={save.help} onPick={help => set({ help })} />)}
    {row('Level', 'How fast the train moves', <Choices label="Level" items={[['easy', 'Easy'], ['normal', 'Normal'], ['fast', 'Fast']]} value={save.speed} onPick={speed => set({ speed })} />)}
    {row('Word size', 'Letters on the sign board', <Choices label="Word size" items={[[false, 'Normal'], [true, 'Large']]} value={save.large} onPick={large => set({ large })} />)}
    {row('Train sound', '', slide('Train sound', 'sfx'))}{row('Music', '', slide('Music', 'music'))}
    <div className="panel-row"><button type="button" className="go" onClick={onClose}>{onMenu ? 'Continue' : 'Done'}</button>{onMenu && <button type="button" className="go plain" onClick={onMenu}>Leave game</button>}</div>
  </Panel>;
}
