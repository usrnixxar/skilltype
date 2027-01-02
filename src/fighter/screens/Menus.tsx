import { LoadingScreen, leaveFor, Spinner } from '../../components/Loading';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FIGHTERS, type Look } from '../art/fighter';
import type { GhostView } from '../art/stage';
import { play } from '../audio';
import type { Profile, Save } from '../profile';
import { fetchWeeklyLeaderboard, type LeaderboardEntry, type LeaderboardResponse } from '../../utils/leaderboardApi';
import type { Person } from '../net/online';
import { Btn, Fighter, Icon, Logo, Portrait, useStage, isTouch } from '../ui';

/** The fighter is chosen before the first fight. The name is the SkillType account name. */
export function ChooseFighter({ old, name, onSave, onBack }: { old: Look | null; name: string; onSave(l: Look): void; onBack?(): void }) {
  const [look, setLook] = useState<Look | null>(old);
  return <div className="page create">
    <Top title="Choose your fighter" onBack={onBack} />
    <p className="lead">Playing as {name}</p>
    <div className="picks" role="radiogroup" aria-label="Fighter">
      {(['male', 'female'] as Look[]).map(l => <button key={l} type="button" role="radio" aria-checked={look === l} className={`pick ${l}${look === l ? ' on' : ''}`} onClick={() => { play.click(); setLook(l); }}>
        <span className="rays" /><Fighter look={l} />
        <span className="plate"><strong>{FIGHTERS[l].name}</strong><small>{FIGHTERS[l].label} · {FIGHTERS[l].title}</small></span>
      </button>)}
    </div>
    <Btn kind="main" disabled={!look} onClick={() => onSave(look!)}>{look ? `Continue with ${FIGHTERS[look].name}` : 'Pick a fighter to continue'}</Btn>
  </div>;
}

export const Top = ({ title, onBack, children }: { title: string; onBack?(): void; children?: ReactNode }) => <header className="top">
  {onBack ? <Btn kind="round" label="Back" onClick={onBack}><Icon name="back" /></Btn> : <span className="round-gap" />}<h2>{title}</h2>{children ?? <span className="round-gap" />}
</header>;

export function Home({ save, profile: p, online, demo, muted, onMute, go }: { save: Save; profile: Profile; demo: boolean; online: number | null; muted: boolean; onMute(): void; go(to: 'play' | 'settings' | 'help' | 'board' | 'player'): void }) {
  const canvas = useRef<HTMLCanvasElement>(null), wait = useRef(1), n = useRef(0);
  useStage(canvas, 'night', s => { s.actor(p.look, 'left', 0.98); }, (s, dt) => {
    // A quiet demo fight behind the menu.
    const a = s.actors[0], right = s.W > 1000 ? s.W * 0.5 : s.W * 0.92;
    if (s.ghosts.length < 3 && Math.random() < dt) s.ghosts.push({ id: ++n.current, kind: n.current % 3, x: right, y: s.ground - 120 - (n.current % 3) * 110, size: 44, hurt: 0, typed: 0, alpha: 0 } as GhostView);
    for (const g of s.ghosts) { g.x -= 55 * dt; g.y += Math.sin(s.t * 2 + g.id) * 0.4; g.alpha = Math.min(1, (g.alpha ?? 0) + dt * 1.5); }
    wait.current -= dt; a.power = Math.max(0.35, a.power - dt * 0.3);
    const g = s.ghosts.find(x => !x.dying && x.x < right - 40);
    if (wait.current <= 0 && g) {
      g.typed = (g.typed ?? 0) + 1; const last = g.typed >= 5; wait.current = last ? 1.6 : 0.17; a.power = Math.min(1, a.power + 0.12); if (last) g.dying = true;
      s.fire(a, () => g, () => { g.hurt = 1; if (last) { s.pop(g.x, g.y, g.kind); s.ghosts = s.ghosts.filter(x => x !== g); } });
    }
  });
  const [leaving, setLeaving] = useState(false);
  return <div className="home">
    {leaving && <LoadingScreen label="Opening home page…" show="page" />}
    <canvas ref={canvas} className="stage" /><div className="shade" />
    <header className="homebar">
      <button type="button" className="chip" onClick={() => { play.click(); go('player'); }}><Portrait look={p.look} /><span><strong>{p.name}</strong><small>Change fighter</small></span></button>
      {demo ? <span className="live">Free demo</span> : <span className="live">{online === null ? <><Spinner />Connecting…</> : <><i />{online}<span>online</span></>}</span>}
      <Btn kind="round" label="SkillType home page" onClick={() => { setLeaving(true); leaveFor('/'); }}><Icon name="home" /></Btn>
      <Btn kind="round" label={muted ? 'Turn sound on' : 'Mute sound'} onClick={onMute}><Icon name={muted ? 'mute' : 'sound'} /></Btn>
    </header>
    <main className="menu">
      <Logo />
      <Btn kind="main play" onClick={() => go('play')}>Play</Btn>
      <div className="row"><Btn onClick={() => go('help')}><Icon name="help" />How to play</Btn><Btn onClick={() => go('settings')}><Icon name="gear" />Settings</Btn><Btn kind="wide" onClick={() => go('board')}><Icon name="cup" />Leaderboard</Btn></div>
      <dl className="stats"><div><dt>Solo best</dt><dd>{save.soloBest.toLocaleString('en-IN')}</dd></div><div><dt>Solo level</dt><dd>{save.soloLevel || '–'}</dd></div><div><dt>Bot level</dt><dd>{save.botLevel}</dd></div><div><dt>Online wins</dt><dd>{save.wins}</dd></div></dl>
    </main>
  </div>;
}

const MODES = [
  { id: 'solo', title: 'Solo', text: '', art: 'ghost' },
  { id: 'multi', title: 'Multiplayer', text: '', art: 'vs' },
  { id: 'bot', title: 'Bot 1v1', text: '', art: 'bot' },
  { id: 'room', title: 'Create or join room', text: 'Share a room ID and fight a friend.', art: 'room' },
] as const;
export type Mode = (typeof MODES)[number]['id'];
export function Modes({ look, onPick, onBack }: { look: Look; onPick(m: Mode): void; onBack(): void }) {
  const other: Look = look === 'male' ? 'female' : 'male';
  return <div className="page"><Top title="Choose a mode" onBack={onBack} />
    <div className="modes">{MODES.map(m => <button key={m.id} type="button" className={`mode ${m.id}`} onClick={() => { play.click(); onPick(m.id); }}>
      <span className="art" aria-hidden="true">
        {m.art === 'ghost' && <><Fighter look={look} /><GhostArt /></>}
        {m.art === 'vs' && <><Fighter look={look} /><Fighter look={other} className="flip" /></>}
        {m.art === 'bot' && <><Fighter look={look} /><Fighter look={other} className="flip robot" /></>}
        {m.art === 'room' && <span className="code">{[...'48215'].map((c, i) => <b key={i}>{c}</b>)}</span>}
      </span><strong>{m.title}</strong>{m.text && <span className="text">{m.text}</span>}</button>)}</div>
  </div>;
}
const GhostArt = () => <svg className="gart" viewBox="0 0 120 120"><path d="M20 62C20 0 98 0 98 62V104L85 93 72 106 59 93 46 106 33 93 20 104Z" fill="#d8fff3" stroke="#0b171c" strokeWidth="6" strokeLinejoin="round" /><path d="M33 40L52 50 50 62H36ZM82 40L62 50 64 62H78Z" fill="#0b171c" /><path d="M42 74H76Q74 90 59 90T42 74Z" fill="#0b171c" /></svg>;

export function LevelPicker({ title, unlocked, wpm, note, onPick, onBack }: { title: string; unlocked: number; wpm(l: number): number; note: string; onPick(l: number): void; onBack(): void }) {
  return <div className="page"><Top title={title} onBack={onBack} /><p className="lead">{note}</p>
    <div className="levels">{Array.from({ length: 20 }, (_, i) => i + 1).map(l => <button key={l} type="button" disabled={l > unlocked} className={l === unlocked ? 'level next' : 'level'} aria-label={`Level ${l}, ${wpm(l)} WPM${l > unlocked ? ', locked' : ''}`} onClick={() => { play.click(); onPick(l); }}>
      <strong>{l > unlocked ? <Icon name="lock" /> : l}</strong><small>{wpm(l)} WPM</small></button>)}</div>
  </div>;
}

export function Online({ people, me, connected, asking, onAsk, onBot, onBack }: { people: Person[]; me: Profile; connected: boolean; asking: string; onAsk(p: Person): void; onBot(): void; onBack(): void }) {
  const [s, setS] = useState(0);
  useEffect(() => { const t = window.setInterval(() => setS(x => x + 1), 1000); return () => window.clearInterval(t); }, []);
  const free = people.filter(p => p.status !== 'busy');
  return <div className="page"><Top title="Multiplayer" onBack={onBack} />
    <div className="search card"><div className="radar"><Portrait look={me.look} /></div><div><strong>{connected ? 'Finding an opponent' : 'Connecting'}</strong><p role="status">{connected ? `Searching for ${s} seconds. The fight starts as soon as someone joins.` : <><Spinner />Checking your connection.</>}</p></div>
      {s >= 12 && <Btn onClick={onBot}>Play a bot instead</Btn>}</div>
    <h3>Online now ({people.length})</h3>
    {free.length ? <ul className="people">{free.slice(0, 40).map(p => <li key={p.id}><Portrait look={p.look} /><span><strong>{p.name}</strong>{p.status === 'searching' && <small>Searching</small>}</span><Btn disabled={!!asking} onClick={() => onAsk(p)}>{asking === p.id ? <><Spinner />Waiting…</> : 'Challenge'}</Btn></li>)}</ul>
      : <p className="lead">No one else is free right now. Share the game with a friend, or keep searching.</p>}
  </div>;
}

export function RoomDoor({ onCreate, onJoin, onBack, start = '' }: { onCreate(): void; onJoin(code: string): void; onBack(): void; start?: string }) {
  const [code, setCode] = useState(start), ok = code.length === 5;
  return <div className="page"><Top title="Play with a friend" onBack={onBack} />
    <div className="doors"><section className="card"><h3>Create a room</h3><p>You get a 5-digit room ID to share.</p><Btn kind="main" onClick={onCreate}>Create room</Btn></section>
      <form className="card" onSubmit={e => { e.preventDefault(); if (ok) onJoin(code); }}><h3>Join a room</h3><label htmlFor="code">Room ID</label><input id="code" className="codebox" value={code} maxLength={5} autoComplete="off" inputMode="numeric" placeholder="48215" onChange={e => setCode(e.target.value.replace(/\D/g, ''))} /><Btn kind="main" disabled={!ok} onClick={() => onJoin(code)}>Join room</Btn></form></div>
  </div>;
}

export function Settings({ save, set, onClose, onLogout, demo }: { demo: boolean; save: Save; set(s: Partial<Save>): void; onClose(): void; onLogout(): Promise<void> }) {
  const [out, setOut] = useState<'' | 'busy' | 'failed'>('');
  return <Modal title="Settings" onClose={onClose}>
    <label className="slide">Sound effects <output>{save.sfx}</output><input type="range" min={0} max={100} step={5} value={save.sfx} onChange={e => set({ sfx: +e.target.value })} onPointerUp={() => play.shot()} /></label>
    <label className="slide">Music <output>{save.music}</output><input type="range" min={0} max={100} step={5} value={save.music} onChange={e => set({ music: +e.target.value })} /></label>
    <label className="check"><input type="checkbox" checked={save.shake} onChange={e => set({ shake: e.target.checked })} />Screen shake</label>
    {isTouch() && <label className="check"><input type="checkbox" checked={save.softKeys} onChange={e => set({ softKeys: e.target.checked })} /><span>On-screen keyboard<small>Turn off when a real keyboard is connected.</small></span></label>}
    <Btn disabled={out === 'busy'} onClick={() => { setOut('busy'); onLogout().catch(() => setOut('failed')); }}>{out === 'busy' ? <><Spinner />Logging out…</> : demo ? 'Log in' : 'Log out'}</Btn>
    {out === 'busy' && <LoadingScreen label={demo ? 'Opening login…' : 'Logging out…'} show="page" />}
    {out === 'failed' && <p className="error" role="alert">Logout failed. Check your internet and try again.</p>}
  </Modal>;
}
/** The SkillType leaderboard: Top 10 and the player's own rank. */
export function Board({ playerId, onClose }: { playerId: string; onClose(): void }) {
  const [type, setType] = useState<'weekly' | 'daily'>('weekly'), [data, setData] = useState<LeaderboardResponse | null>(null), [failed, setFailed] = useState(false), [run, setRun] = useState(0);
  useEffect(() => {
    let stop = false; setData(null); setFailed(false);
    fetchWeeklyLeaderboard(playerId, type).then(d => { if (!stop) setData(d); }).catch(() => { if (!stop) setFailed(true); });
    return () => { stop = true; };
  }, [playerId, type, run]);
  const top = data?.entries ?? [], mine = data?.playerRank, row = (e: LeaderboardEntry) => <li key={e.playerId} className={e.playerId === playerId ? 'me' : ''}><b>{e.rank}</b><span>{e.playerName}</span><strong>{Number(e.points ?? e.weeklyPoints ?? 0).toLocaleString('en-IN')}</strong></li>;
  return <Modal title="Leaderboard" onClose={onClose}>
    <div className="row tabs"><Btn kind={type === 'weekly' ? 'on' : ''} onClick={() => setType('weekly')}>This week</Btn><Btn kind={type === 'daily' ? 'on' : ''} onClick={() => setType('daily')}>Today</Btn></div>
    <p className="lead">Points from Cosmic Keys</p>
    {failed ? <><p className="error" role="alert">The leaderboard did not load.</p><Btn onClick={() => setRun(x => x + 1)}>Try again</Btn></> : !data ? <p className="lead" role="status"><Spinner />Loading…</p> : !top.length ? <p className="lead">No scores yet.</p>
      : <ol className="board">{top.map(row)}{mine && !top.some(e => e.playerId === playerId) && row(mine)}</ol>}
  </Modal>;
}
export function Help({ onClose }: { onClose(): void }) {
  return <Modal title="How to play" onClose={onClose}><ul className="help">
    <li><strong>Every correct letter fires a bullet.</strong> A 6-letter word fires 6 bullets.</li>
    <li><strong>Solo:</strong> type the word above a ghost before it reaches you. The third ghost that hits you ends the game. Clearing a level gives one hit back.</li>
    <li><strong>Space bar in Solo:</strong> clears every ghost on screen. You can use it 3 times in a game.</li>
    <li><strong>Bot and online fights:</strong> both players see the same word. Each bullet takes 1 health. Finish first and the next word appears for both.</li>
    <li><strong>Time:</strong> a fight lasts up to 90 seconds. When time ends, the player with more health wins.</li>
    <li><strong>Mistakes</strong> fire nothing and reset your power flames.</li></ul></Modal>;
}
export function Modal({ title, onClose, children, close: label = 'Done' }: { title: string; onClose(): void; children: ReactNode; close?: string }) {
  const box = useRef<HTMLDivElement>(null), shut = useRef(onClose); shut.current = onClose;
  useEffect(() => {
    const from = document.activeElement as HTMLElement | null; box.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); shut.current(); }
      if (e.key !== 'Tab') return;
      const all = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled),input')], a = document.activeElement;
      if (e.shiftKey ? a === all[0] || a === box.current : a === all[all.length - 1]) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0]?.focus(); }
    };
    window.addEventListener('keydown', key, true);
    return () => { window.removeEventListener('keydown', key, true); from?.focus?.(); };
  }, []);
  return <div className="veil" onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}><div ref={box} className="card modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}><h2>{title}</h2>{children}<Btn kind={label === 'Done' ? 'main' : ''} onClick={onClose}>{label}</Btn></div></div>;
}
