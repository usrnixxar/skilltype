import { leaveFor, Spinner } from '../components/Loading';
import { useCallback, useEffect, useRef, useState } from 'react';
import { setVolumes, wakeAudio } from './audio';
import { botWpm } from './game/duel';
import { LEVELS, levelWpm } from './game/solo';
import { Lobby, MY_ID, Room, newCode, type Player, type StartInfo } from './net/online';
import { loadSave, publicName, storeSave, type Profile, type Save } from './profile';
import { logoutPlayer } from '../utils/playerSession';
import type { PlayerProfile } from '../utils/playerProfile';
import { Intro } from './screens/Intro';
import { Board, ChooseFighter, Help, Home, LevelPicker, Modal, Modes, Online, RoomDoor, Settings, Top } from './screens/Menus';
import { Duel, Solo, type Wire } from './screens/Fights';
import { Btn, Icon, Portrait } from './ui';

type Screen = 'intro' | 'player' | 'home' | 'modes' | 'solo-levels' | 'bot-levels' | 'solo' | 'bot' | 'online' | 'door' | 'room' | 'duel';
const invited = (new URLSearchParams(location.search).get('room') ?? '').replace(/\D/g, '').slice(0, 5);

/** `demo` is a visitor without a login: the first solo level and the first bot. */
export default function App({ account, demo = false }: { account: PlayerProfile; demo?: boolean }) {
  const [login, setLogin] = useState(''), needLogin = (why: string) => { setLogin(why); };
  const [save, setSave] = useState<Save>(() => loadSave(account.id)), [screen, setScreen] = useState<Screen>('intro'), [modal, setModal] = useState<'settings' | 'help' | 'board' | null>(null);
  const [level, setLevel] = useState(1), [run, setRun] = useState(0), [, draw] = useState(0), [note, setNote] = useState('');
  const [ask, setAsk] = useState<{ from: Player; room: string } | null>(null), [asking, setAsking] = useState('');
  const [start, setStart] = useState<StartInfo | null>(null), [again, setAgain] = useState({ me: false, foe: false }), [quick, setQuick] = useState(false);
  const lobby = useRef<Lobby | null>(null), room = useRef<Room | null>(null), wire = useRef<Wire | null>(null), foe = useRef<Player | null>(null);
  const change = useCallback((f: (o: Save) => Partial<Save>) => setSave(o => { const n = { ...o, ...f(o) }; storeSave(account.id, n); return n; }), [account.id]);
  const update = useCallback((s: Partial<Save>) => change(() => s), [change]);
  const setKeys = (on: boolean) => { update({ softKeys: on }); setNote(on ? 'On-screen keyboard is on.' : 'On-screen keyboard is off. Type on your own keyboard.'); };
  const p: Profile | null = save.look && { look: save.look, name: publicName(account.name) }, muted = save.sfx === 0 && save.music === 0;

  useEffect(() => setVolumes(save.sfx, save.music), [save.sfx, save.music]);
  useEffect(() => { const w = () => wakeAudio(); window.addEventListener('pointerdown', w); window.addEventListener('keydown', w); return () => { window.removeEventListener('pointerdown', w); window.removeEventListener('keydown', w); }; }, []);
  useEffect(() => { if (!note) return; const t = window.setTimeout(() => setNote(''), 4500); return () => window.clearTimeout(t); }, [note]);

  const me = (): Player => ({ id: MY_ID, ...p! });
  const openRoom = useCallback((code: string, host: boolean, auto: boolean, player: Player) => {
    room.current?.close();
    setStart(null); setAgain({ me: false, foe: false }); setQuick(auto); foe.current = null;
    const r: Room = new Room(code, host, player, {
      change: () => { if (room.current !== r) return; if (r.foe) foe.current = r.foe; if (r.state === 'joined' && auto && host) window.setTimeout(() => { if (room.current === r && r.state === 'joined') r.start(); }, 900); draw(x => x + 1); },
      start: s => { setAgain({ me: false, foe: false }); setStart(s); setScreen('duel'); lobby.current?.set('busy'); },
      foe: (n, s) => wire.current?.foe(n, s), end: (n, w) => wire.current?.end(n, w), again: () => setAgain(a => ({ ...a, foe: true })),
    });
    room.current = r; setScreen('room');
  }, []);
  useEffect(() => { if (again.me && again.foe && room.current?.host) room.current.start(); }, [again]);

  // One live lobby for as long as the player has an ID.
  const key = p ? `${p.name}|${p.look}` : '';
  useEffect(() => {
    if (!p || demo) return;
    const player = { id: MY_ID, ...p };
    const l = new Lobby(player, {
      change: () => draw(x => x + 1),
      match: m => { setAsk(null); setAsking(''); openRoom(m.room, m.host, true, player); },
      asked: (from, code) => setAsk({ from, room: code }),
      refused: name => { setAsking(''); setNote(name ? `${name} can't fight right now.` : 'No answer to your challenge.'); },
    });
    lobby.current = l;
    return () => { l.close(); lobby.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => { if (!ask) return; const t = window.setTimeout(() => setAsk(null), 18000); return () => window.clearTimeout(t); }, [ask]);

  const home = () => { room.current?.close(); room.current = null; setAsking(''); lobby.current?.set('home'); if (location.search) history.replaceState(null, '', location.pathname); setScreen('home'); };
  const begin = (s: Screen) => { lobby.current?.set('busy'); setAsk(null); setRun(r => r + 1); setScreen(s); };
  const afterIntro = () => { if (!p) setScreen('player'); else if (invited.length === 5) openRoom(invited, false, false, me()); else setScreen('home'); };
  const r = room.current, people = lobby.current?.people ?? [];

  let view;
  if (screen === 'intro') view = <Intro look={p?.look ?? 'male'} onDone={afterIntro} />;
  else if (screen === 'player' || !p) view = <ChooseFighter old={save.look} name={account.name} onBack={p ? () => setScreen('home') : undefined} onSave={look => { update({ look }); if (!p && invited.length === 5) openRoom(invited, false, false, { id: MY_ID, look, name: publicName(account.name) }); else setScreen('home'); }} />;
  else if (screen === 'home') view = <Home save={save} profile={p} demo={demo} online={lobby.current?.online ? people.length + 1 : null} muted={muted} onMute={() => update(muted ? { sfx: 70, music: 35 } : { sfx: 0, music: 0 })} go={t => (t === 'play' ? setScreen('modes') : t === 'player' ? setScreen('player') : setModal(t))} />;
  else if (screen === 'modes') view = <Modes look={p.look} onBack={home} onPick={m => { if (demo && (m === 'room' || m === 'multi')) { needLogin('Log in to fight real players online.'); return; } if (m === 'solo') setScreen('solo-levels'); if (m === 'bot') setScreen('bot-levels'); if (m === 'room') setScreen('door'); if (m === 'multi') { lobby.current?.set('searching'); setScreen('online'); } }} />;
  else if (screen === 'solo-levels') view = <LevelPicker title="Solo" note={demo ? 'Level 1 is free. Log in to play the others.' : 'Pick where to start. Reach a level once to unlock it.'} unlocked={demo ? 1 : Math.max(1, save.soloLevel)} wpm={levelWpm} onPick={l => { setLevel(l); begin('solo'); }} onBack={() => setScreen('modes')} />;
  else if (screen === 'bot-levels') view = <LevelPicker title="Bot 1v1" note={demo ? 'The first bot is free. Log in to fight the others.' : 'Beat a bot to unlock the next, faster one.'} unlocked={demo ? 1 : save.botLevel} wpm={botWpm} onPick={l => { setLevel(l); begin('bot'); }} onBack={() => setScreen('modes')} />;
  else if (screen === 'solo') view = <Solo key={run} onDemoOver={demo ? () => needLogin('You cleared the free level. Log in to play all 20 levels and save your best score.') : undefined} profile={p} save={save} onKeys={setKeys} level={level} onExit={home} onEnd={(l, s) => change(o => ({ soloBest: Math.max(o.soloBest, s), soloLevel: Math.max(o.soloLevel, l) }))} />;
  else if (screen === 'bot') view = <Duel key={run} profile={p} save={save} onKeys={setKeys} rival={{ kind: 'bot', level }} onExit={home} onAgain={() => setRun(x => x + 1)} onNext={demo ? () => needLogin('You beat the first bot. Log in to fight the faster ones.') : () => { setLevel(l => l + 1); setRun(x => x + 1); }} onEnd={w => { if (w === 'me') change(o => ({ botLevel: Math.min(LEVELS, Math.max(o.botLevel, level + 1)) })); }} />;
  else if (screen === 'online') view = <Online people={people} me={p} connected={!!lobby.current?.online} asking={asking} onAsk={x => { setAsking(x.id); lobby.current?.ask(x.id); }} onBot={() => { lobby.current?.set('home'); setScreen('bot-levels'); }} onBack={() => { lobby.current?.set('home'); setAsking(''); setScreen('modes'); }} />;
  else if (screen === 'door') view = <RoomDoor onCreate={() => openRoom(newCode(), true, false, me())} onJoin={c => openRoom(c, false, false, me())} onBack={() => setScreen('modes')} />;
  else if (screen === 'duel' && r && start && foe.current) view = <Duel key={`${r.code}-${start.round}`} profile={p} save={save} onKeys={setKeys} rival={{ kind: 'room', room: r, foe: foe.current, seed: start.seed, round: start.round, wire, foeAgain: again.foe, foeLeft: r.state === 'left' || r.state === 'offline' }} onExit={home} onAgain={() => { r.sendAgain(); setAgain(a => ({ ...a, me: true })); }} onEnd={w => change(o => ({ wins: o.wins + Number(w === 'me'), losses: o.losses + Number(w === 'foe') }))} />;
  else if (r) view = <Waiting room={r} me={me()} quick={quick} onNote={setNote} onBack={home} onRetry={() => openRoom(r.code, r.host, quick, me())} onSearch={() => { room.current?.close(); room.current = null; lobby.current?.set('searching'); setScreen('online'); }} />;
  else view = null;

  return <div className="app">{view}
    {modal === 'settings' && <Settings save={save} set={update} onClose={() => setModal(null)} demo={demo} onLogout={async () => { if (demo) { leaveFor('/?login=fighter'); return; } await logoutPlayer(account); leaveFor('/'); }} />}
    {modal === 'help' && <Help onClose={() => setModal(null)} />}
    {modal === 'board' && <Board playerId={account.id} onClose={() => setModal(null)} />}
    {ask && p && screen !== 'intro' && <Modal close="Not now" title={`${ask.from.name} challenges you`} onClose={() => { lobby.current?.answer(ask.from.id, ask.room, false); setAsk(null); }}><div className="versus"><Portrait look={p.look} /><b>VS</b><Portrait look={ask.from.look} /></div><Btn kind="main" onClick={() => lobby.current?.answer(ask.from.id, ask.room, true)}>Accept fight</Btn></Modal>}
    {login && <Modal close="Not now" title="Log in free" onClose={() => { setLogin(''); setScreen('home'); }}><p>{login}</p><Btn kind="main" onClick={() => leaveFor('/?login=fighter')}>Log in</Btn></Modal>}
    {note && <div className="toast" role="status">{note}</div>}
  </div>;
}

function Waiting({ room, me, quick, onBack, onRetry, onSearch, onNote }: { room: Room; me: Player; quick: boolean; onBack(): void; onRetry(): void; onSearch(): void; onNote(s: string): void }) {
  const copy = async (text: string, done: string) => { try { await navigator.clipboard.writeText(text); onNote(done); } catch { onNote('Copy is blocked here. Select the room ID to copy it.'); } };
  const s = room.state, bad = { missing: 'No room with this ID is open. Check the ID, or ask your friend to create a new room.', full: 'This room already has two players.', offline: "Can't connect. Check your internet and try again.", left: 'The other player left the room.' }[s as string];
  return <div className="page"><Top title={quick ? 'Opponent found' : room.host ? 'Your room' : 'Joining room'} onBack={onBack} />
    {!quick && <div className="roomid"><span>Room ID</span><strong className="code">{[...room.code].map((c, i) => <b key={i}>{c}</b>)}</strong>
      {room.host && <div className="row"><Btn onClick={() => copy(room.code, 'Room ID copied')}><Icon name="copy" />Copy ID</Btn><Btn onClick={() => copy(`${location.origin}${location.pathname}?room=${room.code}`, 'Invite link copied')}><Icon name="copy" />Copy invite link</Btn></div>}</div>}
    <div className="seats"><div className="seat"><Portrait look={me.look} /><strong>{me.name}</strong><small>You</small></div><b>VS</b>
      {room.foe ? <div className="seat"><Portrait look={room.foe.look} /><strong>{room.foe.name}</strong><small>Opponent</small></div> : <div className="seat empty"><Icon name="person" /><strong>{s === 'waiting' ? 'Waiting…' : s === 'connecting' ? <><Spinner />Connecting…</> : 'Empty'}</strong><small>{s === 'waiting' ? 'Share the room ID' : ' '}</small></div>}</div>
    {bad ? <><p className="error" role="alert">{bad}</p>{quick ? <Btn kind="main" onClick={onSearch}>Find another opponent</Btn> : room.host && s === 'left' ? <Btn kind="main" onClick={() => room.reopen()}>Wait for another player</Btn> : <Btn kind="main" onClick={onRetry}>Try again</Btn>}</>
      : s === 'joined' ? (quick ? <p className="lead" role="status">The fight is about to start.</p> : room.host ? <Btn kind="main" autoFocus onClick={() => room.start()}>Start fight</Btn> : <p className="lead" role="status">Waiting for {room.foe?.name} to start the fight.</p>)
        : <p className="lead" role="status">{s === 'waiting' ? 'The fight can start when your friend joins.' : <><Spinner />Connecting to the room.</>}</p>}
  </div>;
}
