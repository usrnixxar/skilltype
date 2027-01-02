import { record } from '../../utils/progress';
import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import type { Look } from '../art/fighter';
import type { Actor, GhostView, Stage } from '../art/stage';
import { play } from '../audio';
import { BOT_LEVELS, BotPlayer, DUEL_HP, DuelGame, botName, botWpm, type Side, type Winner } from '../game/duel';
import { LEVELS, SOLO_CLEARS, SOLO_HITS, SoloGame, levelWpm } from '../game/solo';
import type { Player, Room } from '../net/online';
import type { Profile, Save } from '../profile';
import { Btn, Fighter, Icon, KeysButton, Portrait, useStage, useTyping } from '../ui';

const RED = '#ff5a4d', YELLOW = '#ffd45e';
function useCount(key: unknown, on = true) {
  const [n, setN] = useState(3);
  useEffect(() => {
    if (!on) return;
    setN(3); play.count(); let v = 3;
    const t = window.setInterval(() => { v--; setN(v); if (v > 0) play.count(); else { play.go(); window.clearInterval(t); } }, 800);
    return () => window.clearInterval(t);
  }, [key, on]);
  return n;
}
const Count = ({ n }: { n: number }) => <div className="count" key={n} aria-live="assertive">{n > 0 ? n : 'Fight!'}</div>;
function useLater(on: boolean, ms: number) { const [v, set] = useState(false); useEffect(() => { if (!on) { set(false); return; } const t = window.setTimeout(() => set(true), ms); return () => window.clearTimeout(t); }, [on, ms]); return v; }

function Bar({ name, sub, look, hp, max, side, robot }: { name: string; sub?: string; look: Look; hp: number; max: number; side: 'left' | 'right'; robot?: boolean }) {
  const u = Math.max(0, hp / max);
  return <div className={`bar ${side}`}><Portrait look={look} robot={robot} /><div className="barbody"><div className="barname"><strong>{name}</strong>{sub && <small>{sub}</small>}</div>
    <div className="hp" role="meter" aria-label={`${name} health`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp}><i className="late" style={{ transform: `scaleX(${u})` }} /><i className={u > 0.5 ? 'good' : u > 0.25 ? 'mid' : 'low'} style={{ transform: `scaleX(${u})` }} /><span>{hp}</span></div></div></div>;
}
/** Before every 1v1: both fighters slam in from the sides, then the picture splits open. */
function Versus({ left, right }: { left: { look: Look; name: string }; right: { look: Look; name: string; robot?: boolean } }) {
  useEffect(() => { const t = window.setTimeout(play.vs, 420); return () => window.clearTimeout(t); }, []);
  return <div className="vs" role="img" aria-label={`${left.name} versus ${right.name}`}>
    <div className="half l"><span className="lines" /><Fighter look={left.look} /><strong>{left.name}</strong></div>
    <div className="half r"><span className="lines" /><Fighter look={right.look} className={right.robot ? 'robot' : ''} /><strong>{right.name}</strong></div>
    <svg className="bolt" viewBox="0 0 100 600" preserveAspectRatio="none"><path d="M70 0L38 190 62 200 26 400 54 408 30 600" /></svg>
    <b>VS</b>
  </div>;
}
const Heart = ({ on }: { on: boolean }) => <svg className={on ? 'heart' : 'heart off'} viewBox="0 0 32 30" aria-hidden="true"><path d="M16 27C6 20 3 15 3 10a6.500 6.500 0 0 1 13-2 6.500 6.500 0 0 1 13 2c0 5-3 10-13 17z" /></svg>;
function Result({ title, tone, stats, children }: { title: string; tone: 'win' | 'lose' | 'draw'; stats: [string, ReactNode][]; children: ReactNode }) {
  return <div className="veil result"><div className={`card modal ${tone}`} role="dialog" aria-modal="true" aria-label={title}><h2>{title}</h2><dl className="stats">{stats.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>{children}</div></div>;
}

export function Solo({ profile, save, level, onKeys, onDemoOver, onEnd, onExit }: { profile: Profile; save: Save; level: number; onKeys(on: boolean): void; onDemoOver?(): void; onEnd(level: number, score: number): void; onExit(): void }) {
  const [ended, setEnded] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null), [run, setRun] = useState(0), n = useCount(run), [, draw] = useState(0), [pause, setPause] = useState(false);
  const [banner, setBanner] = useState(0), [wave, setWave] = useState(0), game = useRef<SoloGame>(null!), stageRef = useRef<Stage | null>(null), me = useRef<Actor>(null!), views = useRef(new Map<number, GhostView>()), hud = useRef(0), best = useRef(save.soloBest);
  const make = () => {
    views.current.clear();
    return new SoloGame(level, Date.now() % 1e9, e => {
      const s = stageRef.current; if (!s) return;
      if (e.type === 'shot') { const v = views.current.get(e.ghost.id); play.shot(); if (v) s.fire(me.current, () => v, () => { v.hurt = 1; }, e.last); }
      if (e.type === 'miss') play.miss();
      if (e.type === 'pop') { const v = views.current.get(e.ghost.id); if (v) { s.pop(v.x, v.y, v.kind); if (game.current.combo >= 20) s.text(v.x, v.y - 60, `${game.current.combo} combo`, YELLOW, 26); } views.current.delete(e.ghost.id); play.pop(); }
      if (e.type === 'bite') { const v = views.current.get(e.ghost.id), c = s.chest(me.current); views.current.delete(e.ghost.id); me.current.hurt = 1; s.hurtScreen(); s.burst(c.x, c.y, RED, 14, 1.3); s.text(c.x, c.y - 130, game.current.hits > 0 ? 'Hit!' : 'Out!', RED); if (v) s.ring(v.x, v.y, RED, 80); play.hurt(); }
      if (e.type === 'clear') { const c = s.chest(me.current); for (let i = 0; i < 4; i++) window.setTimeout(() => s.ring(c.x, c.y, i % 2 ? '#fff' : YELLOW, 260 + i * 260), i * 70); s.burst(c.x, c.y, YELLOW, 40, 2.4); s.jolt(1); setWave(x => x + 1); play.clear(); }
      if (e.type === 'level') { play.level(); setBanner(e.level); }
      if (e.type === 'over') { if (e.won) play.win(); else { me.current.down = 0.01; play.lose(); } { const g = game.current; record('game', { right: g.ok, wrong: g.bad, ms: g.time * 1000 }); } onEnd(e.won ? LEVELS : game.current.level, game.current.score); }
      draw(x => x + 1);
    });
  };
  if (!game.current) game.current = make();
  const live = n <= 0 && !pause && !game.current.over;
  useStage(canvas, 'night', s => { stageRef.current = s; s.shakeOn = save.shake; me.current = s.actor(profile.look, 'left', 0.8); }, (s, dt) => {
    const g = game.current;
    if (live) g.update(dt);
    me.current.power += (Math.min(1, g.combo / 40) - me.current.power) * Math.min(1, dt * 4);
    s.ghosts = g.ghosts.map(x => {
      let v = views.current.get(x.id);
      if (!v) { v = { id: x.id, kind: x.kind, x: 0, y: 0, size: 36 + Math.min(16, x.word.length * 1.6), hurt: 0 }; views.current.set(x.id, v); }
      const p = s.ghostSpot(x.pos, x.lane, x.id); v.x = p.x; v.y = p.y; v.word = x.word; v.typed = x.typed; v.active = g.target === x; v.dying = x.dying !== null; return v;
    });
    hud.current += dt; if (hud.current > 0.25) { hud.current = 0; draw(x => x + 1); }
  });
  useEffect(() => { if (!banner) return; const t = window.setTimeout(() => setBanner(0), 1500); return () => window.clearTimeout(t); }, [banner]);
  useEffect(() => { const h = () => { if (document.hidden && !game.current.over) setPause(true); }; document.addEventListener('visibilitychange', h); return () => document.removeEventListener('visibilitychange', h); }, []);
  // The demo ends when the second level starts.
  useEffect(() => { if (banner > 1 && onDemoOver && !ended) { const g = game.current; record('game', { right: g.ok, wrong: g.bad, ms: g.time * 1000 }); setPause(true); setEnded(true); onDemoOver(); } }, [banner, onDemoOver, ended]);
  const typing = useTyping(c => game.current.key(c), live, save.softKeys, () => { if (!game.current.over) setPause(p => !p); }, () => game.current.clear());
  const g = game.current;
  const again = () => { me.current.down = 0; me.current.hurt = 0; best.current = Math.max(best.current, g.score); game.current = make(); setBanner(0); setPause(false); setRun(r => r + 1); };
  return <div className="fight" onPointerUp={typing.focus}><canvas ref={canvas} className="stage" />{typing.input}<KeysButton on={save.softKeys} set={onKeys} />
    <div className="hud solo"><div className="bar left"><Portrait look={profile.look} /><div className="barbody"><div className="barname"><strong>{profile.name}</strong></div><div className="hearts" role="img" aria-label={`${Math.max(0, g.hits)} of ${SOLO_HITS} hits left`}>{Array.from({ length: SOLO_HITS }, (_, i) => <Heart key={i} on={i < g.hits} />)}</div></div></div>
      <div className="lvl"><strong>Level {g.level}</strong><small>{levelWpm(g.level)} WPM · {g.remaining} left</small></div>
      <div className="score"><strong>{g.score.toLocaleString('en-IN')}</strong><small>{g.wpm} WPM · {g.accuracy}%</small></div>
      <Btn kind="round" label="Pause" onClick={() => setPause(true)}><Icon name="pause" /></Btn></div>
    {n > 0 && <Count n={n} />}
    {wave > 0 && <div className="wave" key={`w${wave}`} />}
    {n <= 0 && !g.over && <button type="button" className="clear" disabled={!g.clears} onPointerDown={e => e.preventDefault()} onClick={() => { if (live) g.clear(); }} aria-label={`Clear all ghosts, ${g.clears} left`}><kbd>Space</kbd>Clear ghosts<span aria-hidden="true">{Array.from({ length: SOLO_CLEARS }, (_, i) => <i key={i} className={i < g.clears ? 'on' : ''} />)}</span></button>}
    {banner > 0 && !ended && !g.over && <div className="banner"><strong>Level {banner}</strong><span>{levelWpm(banner)} WPM</span></div>}
    {pause && !ended && !g.over && <div className="veil"><div className="card modal" role="dialog" aria-modal="true" aria-label="Paused"><h2>Paused</h2><Btn kind="main" autoFocus onClick={() => { setPause(false); typing.focus(); }}>Resume</Btn><Btn onClick={again}>Start again</Btn><Btn onClick={onExit}>Leave game</Btn></div></div>}
    {g.over && <Result title={g.over === 'won' ? 'All 20 levels cleared!' : 'The ghosts got you'} tone={g.over === 'won' ? 'win' : 'lose'} stats={[['Score', g.score.toLocaleString('en-IN')], ['Level', g.level], ['Ghosts', g.kills], ['Speed', `${g.wpm} WPM`], ['Accuracy', `${g.accuracy}%`], ['Best combo', g.bestCombo]]}>
      {g.score > best.current && <p className="lead">New best score!</p>}<Btn kind="main" autoFocus onClick={again}>Play again</Btn><Btn onClick={onExit}>Back to menu</Btn></Result>}
  </div>;
}

export interface Wire { foe(round: number, s: Side): void; end(round: number, w: 'host' | 'guest' | 'draw'): void }
export type Rival = { kind: 'bot'; level: number } | { kind: 'room'; room: Room; foe: Player; seed: number; round: number; wire: MutableRefObject<Wire | null>; foeAgain: boolean; foeLeft: boolean };
/** 1v1 against a bot or a person. The same screen and rules for both. */
export function Duel({ profile, save, rival, onKeys, onEnd, onNext, onAgain, onExit }: { profile: Profile; save: Save; rival: Rival; onKeys(on: boolean): void; onEnd(w: Winner): void; onNext?(): void; onAgain(): void; onExit(): void }) {
  const canvas = useRef<HTMLCanvasElement>(null), bot = rival.kind === 'bot', ready = useLater(true, 2100), n = useCount(0, ready), [, draw] = useState(0), [leave, setLeave] = useState(false), [asked, setAsked] = useState(false), [shakeWord, setShakeWord] = useState(0);
  const foeLook: Look = rival.kind === 'bot' ? (profile.look === 'male' ? 'female' : 'male') : rival.foe.look, foeName = rival.kind === 'bot' ? botName(rival.level) : rival.foe.name;
  const stageRef = useRef<Stage | null>(null), me = useRef<Actor>(null!), foe = useRef<Actor>(null!), streak = useRef({ me: 0, foe: 0, foeBad: 0 }), sent = useRef(0), dirty = useRef(false), hud = useRef(0);
  const game = useRef<DuelGame>(null!), ai = useRef<BotPlayer | null>(null);
  const judge = rival.kind === 'bot' || rival.room.host;
  if (!game.current) {
    game.current = new DuelGame(rival.kind === 'bot' ? Date.now() % 1e9 : rival.seed, rival.kind === 'bot' ? 0.1 + rival.level * 0.035 : 0.42, judge, e => {
      const s = stageRef.current; if (!s) return;
      const g = game.current;
      if (e.type === 'shot') {
        const mine = e.from === 'me', a = mine ? me.current : foe.current, b = mine ? foe.current : me.current;
        if (mine) { streak.current.me++; dirty.current = true; play.shot(); } else { streak.current.foe += e.count; play.foeShot(); }
        for (let i = 0; i < Math.min(5, e.count); i++) window.setTimeout(() => { if (stageRef.current === s) s.fire(a, () => { const c = s.chest(b); return { x: c.x, y: c.y - 20 + ((i * 37) % 50) }; }, () => { b.hurt = Math.max(b.hurt, 0.75); if (!mine) s.jolt(0.3); }); }, i * 45);
      }
      if (e.type === 'miss') { streak.current.me = 0; dirty.current = true; setShakeWord(x => x + 1); play.miss(); }
      if (e.type === 'word') { const c = s.muzzle(e.by === 'me' ? me.current : foe.current); s.text(c.x + (e.by === 'me' ? 40 : -40), c.y - 90, 'First!', e.by === 'me' ? YELLOW : RED, 28); s.ring(c.x, c.y, e.by === 'me' ? YELLOW : RED, 60); dirty.current = true; }
      if (e.type === 'over') {
        if (e.winner !== 'draw') { const down = e.winner === 'me' ? foe.current : me.current, c = s.chest(down); down.down = 0.01; s.burst(c.x, c.y, YELLOW, 40, 2); s.ring(c.x, c.y, '#fff', 170); s.jolt(1); s.hold(0.5); }
        if (rival.kind === 'room') { rival.room.sendState(rival.round, g.me); if (rival.room.host) rival.room.sendEnd(rival.round, e.winner === 'draw' ? 'draw' : e.winner === 'me' ? 'host' : 'guest'); }
        if (e.winner === 'me') play.win(); else play.lose();
        record('game', { right: g.me.hits, wrong: g.me.bad, ms: g.time * 1000 });
        onEnd(e.winner);
      }
      draw(x => x + 1);
    });
    if (rival.kind === 'bot') ai.current = new BotPlayer(game.current, rival.level);
  }
  const g = game.current, live = n <= 0 && !g.over;
  useStage(canvas, 'dusk', s => { stageRef.current = s; s.shakeOn = save.shake; me.current = s.actor(profile.look, 'left', 0.84); foe.current = s.actor(foeLook, 'right', 0.84, bot); }, (_s, dt) => {
    // Leaving the tab must not freeze an online fight, so the clock below runs on real time.
    const st = streak.current; if (g.foe.bad !== st.foeBad) { st.foeBad = g.foe.bad; st.foe = 0; }
    me.current.power += (Math.min(1, st.me / 40) - me.current.power) * Math.min(1, dt * 4);
    foe.current.power += (Math.min(1, st.foe / 40) - foe.current.power) * Math.min(1, dt * 4);
    hud.current += dt; if (hud.current > 0.2) { hud.current = 0; draw(x => x + 1); }
  });
  useEffect(() => {
    if (n > 0) return;
    let last = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now(), dt = (now - last) / 1000; last = now;
      if (rival.kind === 'bot' && document.hidden) return;
      g.update(dt); ai.current?.update(Math.min(dt, 0.25));
      if (rival.kind === 'room' && dirty.current && !g.over && now - sent.current > 80) { dirty.current = false; sent.current = now; rival.room.sendState(rival.round, { ...g.me }); }
    }, 25);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n <= 0]);
  const wire = rival.kind === 'room' ? rival.wire : null;
  useEffect(() => {
    if (!wire || rival.kind !== 'room') return;
    const { round, room } = rival;
    wire.current = { foe: (r, s) => { if (r === round) game.current.foeState(s); }, end: (r, w) => { if (r === round) game.current.finish(w === 'draw' ? 'draw' : (w === 'host') === room.host ? 'me' : 'foe'); } };
    return () => { wire.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const left = rival.kind === 'room' && rival.foeLeft;
  useEffect(() => { if (left && !g.over) g.finish('me'); }, [left, g]);
  const typing = useTyping(c => g.key(c), live && !leave, save.softKeys, () => { if (!g.over) setLeave(v => !v); });
  const showResult = useLater(!!g.over, 1300), word = g.word, last = bot && rival.level === BOT_LEVELS;
  return <div className="fight" onPointerUp={typing.focus}><canvas ref={canvas} className="stage" />{typing.input}<KeysButton on={save.softKeys} set={onKeys} />
    <div className="hud duel"><Bar name={profile.name} sub={`${g.speed(g.me)} WPM`} look={profile.look} hp={g.myHp} max={DUEL_HP} side="left" />
      <div className={g.left < 11 ? 'clock hurry' : 'clock'} role="timer">{Math.ceil(g.left)}</div>
      <Bar name={foeName} sub={bot ? `Level ${rival.level} · ${botWpm(rival.level)} WPM` : `${g.speed(g.foe)} WPM`} look={foeLook} hp={g.foeHp} max={DUEL_HP} side="right" robot={bot} /></div>
    <button type="button" className="quit" onClick={() => setLeave(true)} aria-label="Leave fight" title="Leave fight"><Icon name="pause" /></button>
    {!ready && <Versus left={{ look: profile.look, name: profile.name }} right={{ look: foeLook, name: foeName, robot: bot }} />}
    {n > 0 ? ready && <Count n={n} /> : !g.over && <div className="wordbox"><div className="word" key={shakeWord ? `s${shakeWord}` : 'w'} data-miss={shakeWord > 0 || undefined}>{[...word].map((c, i) => <span key={i} className={i < g.me.typed ? 'hit' : i === g.me.typed ? 'now' : ''}>{c}</span>)}</div>
      <div className="race" aria-hidden="true"><i style={{ transform: `scaleX(${g.foeTyped / word.length})` }} /></div><small>{foeName}: {g.foeTyped} of {word.length} letters</small></div>}
    {leave && !g.over && <div className="veil"><div className="card modal" role="dialog" aria-modal="true" aria-label="Leave this fight?"><h2>Leave this fight?</h2><p>{bot ? 'Your progress in this fight is lost.' : 'The fight keeps running, and leaving gives the win to your opponent.'}</p><Btn kind="main" autoFocus onClick={() => { setLeave(false); typing.focus(); }}>Keep fighting</Btn><Btn onClick={onExit}>Leave fight</Btn></div></div>}
    {g.over && showResult && <Result title={g.over === 'me' ? 'You win!' : g.over === 'foe' ? `${foeName} wins` : 'Draw'} tone={g.over === 'me' ? 'win' : g.over === 'foe' ? 'lose' : 'draw'} stats={[['Bullets fired', g.me.hits], ['Speed', `${g.speed(g.me)} WPM`], ['Accuracy', `${g.accuracy(g.me)}%`], ['Health left', g.myHp], [`${foeName}`, `${g.speed(g.foe)} WPM`], ['Time', `${Math.round(g.time)}s`]]}>
      {left && <p className="lead">{foeName} left the fight.</p>}
      {rival.kind === 'bot' ? <>{g.over === 'me' && onNext && !last && <Btn kind="main" autoFocus onClick={onNext}>Next: level {rival.level + 1}</Btn>}{g.over === 'me' && last && <p className="lead">You beat every bot!</p>}<Btn kind={g.over === 'me' && !last ? '' : 'main'} onClick={onAgain}>Fight again</Btn></>
        : !left && <><Btn kind="main" autoFocus disabled={asked} onClick={() => { setAsked(true); onAgain(); }}>{asked ? `Waiting for ${foeName}…` : 'Rematch'}</Btn>{rival.foeAgain && !asked && <p className="lead">{foeName} wants a rematch.</p>}</>}
      <Btn onClick={onExit}>Back to menu</Btn></Result>}
  </div>;
}
