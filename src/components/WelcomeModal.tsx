import React, { useState, useEffect, useRef } from 'react';
import { PlayerProfile, validatePlayerName } from '../utils/playerProfile';
import { loginPlayer, registerGuest, resetGuestPin, SessionConflictError, signInWithGoogle, completeGoogleLogin, setGooglePlayerName } from '../utils/playerSession';
import { GraduationCap, User, Eye, EyeOff, ShieldCheck, ArrowRight, Volume2, VolumeX, X } from 'lucide-react';
import { EXPRESS_PATH, FIGHTER_PATH, setNextGame } from '../utils/nextGame';
import { LoadingScreen, Spinner } from './Loading';
import { NAV, SAVE_BAR, SKY, STRIP } from '../site/headerHtml';
import { adoptGuestProgress } from '../utils/progress';
import { showProgress } from '../site/header';
import '../site/header.css';
import '../landing.css';

// Read before the login library removes it from the address.
let backFromGoogle = typeof window !== 'undefined' && /[#&?](access_token|code|error)=/.test(window.location.hash + window.location.search);

type LoginKind = 'student' | 'guest';
/** `title` is set when a game or footer link opened the popup: the player then picks the login type inside it. */
interface LoginPopup { title?: string }

const GAMES = [
  { name: 'Cosmic Keys', note: 'Type the words, destroy the ships.', image: '/game-cosmic-keys.svg', ready: true },
  { name: 'Typing Fighter', note: 'Fight ghosts, bots and friends.', image: '/game-typing-fighter.webp', ready: true, path: FIGHTER_PATH },
  { name: 'Word Express', note: 'Type in English, Hindi and Urdu.', image: '/game-word-express.webp', ready: true, path: EXPRESS_PATH },
];
/** The reading pages made by site/pages.ts. */
const PAGE_LINKS = [['All typing games', '/typing-games/'], ['Typing speed test', '/typing-speed-test/'], ['Hindi typing game', '/hindi-typing-game/'], ['Kruti Dev keyboard', '/kruti-dev-keyboard/'], ['Urdu typing game', '/urdu-typing-game/'], ['For kids', '/typing-games-for-kids/']];
interface WelcomeModalProps {
  isOpen: boolean;
  activePlayer: PlayerProfile | null;
  onSavePlayerAndStart: (profile: PlayerProfile) => void;
  /** Opens the login popup with this title, for players who come from a demo. */
  askLogin: string;
  onLoginAsked: () => void;
  onOpenCosmicKeys: (section?: 'leaderboard') => void;
  /** Typing Fighter and Word Express are pages of their own. */
  onOpenGame: (path: string, name: string) => void;
  onOpenEvents: () => void;
  onLogout: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}
export const WelcomeModal: React.FC<WelcomeModalProps> = ({ isOpen, activePlayer, onSavePlayerAndStart, askLogin, onLoginAsked, onOpenCosmicKeys, onOpenGame, onOpenEvents, onLogout, isMuted, onToggleMute }) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const visible = isOpen && !activePlayer;
  useEffect(() => {
    if (!isOpen) return;
    const bodyOverflow = document.body.style.overflow;
    const htmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    dialogRef.current?.focus({ preventScroll: true });
    return () => { document.body.style.overflow = bodyOverflow; document.documentElement.style.overflow = htmlOverflow; };
  }, [isOpen]);
  const [kind, setKind] = useState<LoginKind>('student');
  const [popup, setPopup] = useState<LoginPopup | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [showPin,setShowPin]=useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  // Coming back from Google: the player waits on a loading screen, not on a home page that changes after a moment.
  const [finishing, setFinishing] = useState(backFromGoogle);
  const [googleProfile, setGoogleProfile] = useState<PlayerProfile | null>(null);
  const newAccount = useRef('');
  const [guestMode, setGuestMode] = useState<'login'|'create'|'forgot'>('login');
  const [dob, setDob] = useState('');
  const [pendingGuestName, setPendingGuestName] = useState('');
  const [pendingGuestDob, setPendingGuestDob] = useState('');
  useEffect(() => { if (isOpen) { setPopup(null); setKind('student'); setName(''); setPin('');setShowPin(false); setError(''); setGuestMode('login'); setDob(''); setPendingGuestName(''); setPendingGuestDob('');; } }, [isOpen, activePlayer?.id]);
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    const showProblem = (message: string) => { setKind('student'); setPopup({}); setError(message); };
    const finishGoogle = async () => {
      try {
        const result = await completeGoogleLogin(() => !cancelled && window.confirm(
          'This Google account is already logged in on another device.\n\nPress OK to log out that device and continue on this device.'
        ));
        if (cancelled) return;
        if (!result) {
          if (backFromGoogle) {
            window.history.replaceState(null, '', window.location.pathname);
            showProblem('Google login was not completed. Please try again.');
          }
          return;
        }
        if (result.needsName) { setName(result.profile.name); setGoogleProfile(result.profile); setPopup({}); }
        else onSavePlayerAndStart(result.profile);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof SessionConflictError) {
          showProblem('Login cancelled. Your other device is still logged in.');
        } else showProblem(err instanceof Error ? err.message : 'Google login failed');
      } finally {
        if (!cancelled) { backFromGoogle = false; setFinishing(false); }
      }
    };
    void finishGoogle();
    return () => { cancelled = true; };
  }, [visible]);
  // The other games send players here when they are not logged in.
  useEffect(() => {
    const from = new URLSearchParams(window.location.search).get('login'), game = from === 'fighter' ? 'Typing Fighter' : from === 'express' ? 'Word Express' : from === 'home' || from === 'guest' ? 'SkillType' : '';
    if (!visible || !game) return;
    window.history.replaceState(null, '', window.location.pathname);
    if (from === 'guest') { setKind('guest'); setGuestMode('create'); }
    if (!activePlayer) setPopup({ title: from === 'home' || from === 'guest' ? 'Log in to SkillType' : `Log in to play ${game}` });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  useEffect(() => { if (isOpen) showProgress(); }, [isOpen, activePlayer?.id]);
  useEffect(() => {
    if (!visible || !askLogin) return;
    setKind('student'); setGuestMode('login'); setError(''); setPopup({ title: askLogin }); onLoginAsked();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, askLogin]);
  const popupOpen = popup !== null;
  useEffect(() => {
    if (!visible || !popupOpen) return;
    // Phones: focusing the field would open the keyboard before the player has seen the popup.
    const field = window.matchMedia('(pointer: fine)').matches ? panelRef.current?.querySelector<HTMLElement>('input') : null;
    (field ?? panelRef.current)?.focus();
    return () => openerRef.current?.focus();
  }, [visible, popupOpen]);
  if (!isOpen) return null;
  const openLogin = (loginKind: LoginKind, title?: string) => {
    setNextGame(null);
    openerRef.current = document.activeElement as HTMLElement | null;
    setKind(loginKind); setGuestMode('login'); setName(''); setPin(''); setShowPin(false); setDob(''); setError('');
    setPopup({ title });
  };
  const closeLogin = () => {
    if (busy) return;
    setPopup(null); setGoogleProfile(null); setPin(''); setError('');
  };
  const submitGoogleName = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !googleProfile) return;
    const result = validatePlayerName(name);
    if (!result.valid) { setError(result.error || 'Enter your name'); return; }
    setBusy(true); setError('');
    try {
      const profile = await setGooglePlayerName(googleProfile, result.trimmedName);
      setGoogleProfile(null); setName('');
      adoptGuestProgress(profile.id);
      onSavePlayerAndStart(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Name could not be saved. Please retry.');
    } finally { setBusy(false); }
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const result = validatePlayerName(name);
    if (!result.valid) { setError(result.error || 'Enter your name'); return; }
    if ((kind === 'student' || guestMode === 'login') && !/^\d{6}$/.test(pin)) { setError('Enter your 6-digit PIN'); return; }
    if (kind === 'guest' && (guestMode === 'forgot' || guestMode === 'create') && !dob) { setError('Enter your date of birth'); return; }
    if (kind === 'guest' && (guestMode === 'forgot' || guestMode === 'create') && !/^\d{6}$/.test(pin)) { setError('Enter or generate a 6-digit PIN'); return; }
    setBusy(true); setError('');
    try {
      if (kind === 'guest' && guestMode === 'create') {
        await registerGuest(pendingGuestName || result.trimmedName, pendingGuestDob || dob, pin); newAccount.current = pendingGuestName || result.trimmedName;
        setGuestMode('login'); setName(pendingGuestName || result.trimmedName); setDob(''); setPendingGuestName(''); setPendingGuestDob(''); setError('Account created. Login with your name and new PIN.'); setPin('');
        return;
      }
      if (kind === 'guest' && guestMode === 'forgot') {
        await resetGuestPin(result.trimmedName, dob, pin);
        setGuestMode('login'); setError('PIN updated successfully. Login with your new PIN.'); setPin('');
        return;
      }
      const profile = await loginPlayer(kind, result.trimmedName, pin);
      // What a visitor did before signing up belongs to the new account, and to no other.
      if (kind === 'guest' && newAccount.current === result.trimmedName) adoptGuestProgress(profile.id);
      onSavePlayerAndStart(profile);
      setName('');
    } catch (err) {
      if (err instanceof SessionConflictError) {
        const confirmed = window.confirm(
          'This Student ID is already logged in on another device.\n\nPress OK to log out that device and continue on this device.'
        );

        if (confirmed) {
          try {
            onSavePlayerAndStart(
              await loginPlayer(kind, result.trimmedName, pin, true)
            );
          } catch (forceError) {
            setError(
              forceError instanceof Error
                ? forceError.message
                : 'Unable to switch device. Please retry.'
            );
          }
        } else {
          setError('Login cancelled. Your other device is still logged in.');
        }
      } else {
        setError(err instanceof Error ? err.message : 'Login failed. Please retry.');
      }
    } finally {
      setPin('');setShowPin(false);
      setBusy(false);
    }
  };
  const popupTitle = googleProfile ? 'Welcome to SkillType' : popup?.title && guestMode === 'login' ? popup.title
    : kind === 'student' ? 'Student Login' : guestMode === 'create' ? 'Create Guest Account' : guestMode === 'forgot' ? 'Change Guest PIN' : 'Guest Login';
  const waiting = finishing ? 'Signing you in…' : googleBusy ? 'Opening Google…' : !busy ? ''
    : googleProfile ? 'Saving your name…' : kind === 'guest' && guestMode === 'create' ? 'Creating your account…' : kind === 'guest' && guestMode === 'forgot' ? 'Changing your PIN…' : 'Logging in…';
  return <div ref={dialogRef} tabIndex={-1} className="modal-backdrop welcome-screen skilltype-landing" onKeyDown={event => {
    if (event.key === 'Escape' && popup) { event.stopPropagation(); closeLogin(); return; }
    if (event.key !== 'Tab') return;
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), a[href]')).filter(control => !popup || panelRef.current?.contains(control));
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }}>
    {waiting && <LoadingScreen key={waiting} label={waiting} show={finishing ? 'now' : 'late'} />}
    <div className="landing-stars" aria-hidden="true" />
    <div className={`landing-shell${activePlayer ? '' : ' is-guest'}`} aria-hidden={popup ? true : undefined}>
      <header className="sk-top sk-tall landing-top">
        <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: SKY }} />
        <div className="sk-in">
          <div className="sk-brand"><div className="sk-logo"><img src="/skillence-academy-logo.png" alt="Skillence Academy" width="54" height="54" /><span>skilltype<b>.in</b></span></div></div>
          <div className="sk-bar">
            <nav aria-label="Main">{NAV.map(([path, name]) => <a key={path} href={path}>{name}</a>)}</nav>
            <div className="sk-login">{activePlayer ? <>
              <span className="sk-me" title={activePlayer.name}>{activePlayer.name}</span>
              <button type="button" onClick={onOpenEvents} aria-haspopup="dialog">Events</button>
              <button type="button" onClick={onLogout}>Logout</button>
            </> : <>
              <button type="button" className="sk-join" onClick={() => { openLogin('guest'); setGuestMode('create'); }} aria-haspopup="dialog">Sign up free</button>
              <button type="button" onClick={() => openLogin('student')} aria-haspopup="dialog">Log in</button>
            </>}</div>
          </div>
        </div>
      </header>
      <div dangerouslySetInnerHTML={{ __html: STRIP }} />
      <div dangerouslySetInnerHTML={{ __html: SAVE_BAR }} onClick={event => {
        const link = (event.target as HTMLElement).closest<HTMLElement>('[data-login]'); if (!link) return;
        event.preventDefault(); if (link.dataset.login === 'guest') { openLogin('guest'); setGuestMode('create'); } else openLogin('student');
      }} />
      <main className="landing-games">
        <div className="landing-title">{activePlayer && <p className="landing-who">Logged in as {activePlayer.name}</p>}<h2>Choose your game</h2><h1>Free typing games in English, Hindi and Urdu</h1>
          <button type="button" className="landing-sound-toggle" onClick={onToggleMute} aria-label={isMuted ? 'Unmute sound' : 'Mute sound'} title={isMuted ? 'Unmute sound' : 'Mute sound'}>{isMuted ? <VolumeX size={20}/> : <Volume2 size={20}/>}</button>
        </div>
        <div className="landing-game-grid">
          {GAMES.map((game, index) => (
            <button key={index} type="button" className="landing-game" disabled={!game.ready} 
              onClick={() => { if (game.path) onOpenGame(game.path, game.name); else onOpenCosmicKeys(); }}>
              <img src={game.image} alt="" draggable={false} />
              <span className="landing-game-text"><strong>{game.name}</strong><small>{game.note}</small></span>
              {game.ready && <span className="landing-game-play">Play<ArrowRight size={17} aria-hidden="true"/></span>}
            </button>
          ))}
        </div>
      </main>
      <footer className="landing-footer">
        <p className="landing-tagline">Type Fast. Play Smart. <em>Win Rewards.</em></p>
        <nav aria-label="SkillType">
          {['Improve WPM', 'Leaderboard', 'Weekly Rewards'].map(link => (
            <button key={link} type="button" onClick={() => { if (activePlayer) onOpenCosmicKeys(link === 'Improve WPM' ? undefined : 'leaderboard'); else openLogin('student', `Log in to see ${link === 'Improve WPM' ? 'your WPM' : link}`); }} aria-haspopup={activePlayer ? undefined : 'dialog'}>{link}</button>
          ))}
        </nav>
        <p className="landing-description">Play free typing games online to improve your typing speed and accuracy. Try every game without a login, in English, Hindi (Kruti Dev and InScript) or Urdu.</p>
        <p className="landing-powered">POWERED BY SKILLENCE ACADEMY</p>
        <nav className="landing-pages" aria-label="Typing guides">{PAGE_LINKS.map(([name, path]) => <a key={path} href={path}>{name}</a>)}</nav>
      </footer>
    </div>
    {popup && !activePlayer && <div className="landing-popup-layer" onMouseDown={event => { if (event.target === event.currentTarget) closeLogin(); }}>
          <div ref={panelRef} className="welcome-modal-content landing-login-panel" role="dialog" aria-modal="true" aria-labelledby="login-popup-title" tabIndex={-1}>
            <div className="landing-popup-head"><h2 id="login-popup-title">{popupTitle}</h2>
              <button type="button" onClick={closeLogin} disabled={busy} aria-label="Close"><X size={22} aria-hidden="true"/></button></div>
            {googleProfile ? <form autoComplete="off" onSubmit={submitGoogleName} className="welcome-form">
              <div className="form-group"><label htmlFor="google-player-name" className="form-label"><User size={16}/> Choose your player name</label>
                <input id="google-player-name" className="text-input player-name-input" value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={25} required disabled={busy} autoComplete="off" placeholder="Enter your name" aria-describedby="name-rule" />
                <p className="name-rule" id="name-rule">Use your real name. Fake accounts will be removed.</p>
              </div>
              <p className="landing-form-note">This name appears on the leaderboard. You can set it only once.</p>
              {error && <div className="form-error-msg" role="alert">{error}</div>}
              <button type="submit" className="btn btn-primary btn-welcome-start" disabled={busy}><span>{busy ? <><Spinner />Please wait…</> : 'Save & Continue'}</span>{!busy && <ArrowRight size={20}/>}</button>
              <div className="landing-switch"><button type="button" disabled={busy} onClick={() => { setGoogleProfile(null); setName(''); setError(''); }}>Use another login</button></div>
            </form> : <>
            {popup.title && <div className="login-choices" aria-label="Login type">
              <button type="button" aria-pressed={kind === 'student'} className={`login-choice ${kind === 'student' ? 'selected' : ''}`} disabled={busy} onClick={() => { setKind('student'); setError(''); }}><GraduationCap size={21}/><strong>Student Login</strong></button>
              <button type="button" aria-pressed={kind === 'guest'} className={`login-choice ${kind === 'guest' ? 'selected' : ''}`} disabled={busy} onClick={() => { setKind('guest'); setGuestMode('login'); setPin(''); setError(''); }}><User size={21}/><strong>Guest Login</strong></button>
            </div>}
            <form autoComplete="off" onSubmit={submit} className="welcome-form">
              <div className="form-group"><label htmlFor="player-name-input" className="form-label"><User size={16}/> {kind === 'student' ? 'Registered student name' : 'Your name'}</label>
                <input id="player-name-input" className="text-input player-name-input" value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={25} required disabled={busy} autoComplete="off" placeholder={kind === 'student' ? 'Enter your registered name' : 'Enter your name'} aria-describedby="name-rule" />
                <p className="name-rule" id="name-rule">Use your real name. Fake accounts will be removed.</p>
              </div>
              {(kind === 'student' || guestMode === 'login' || guestMode === 'forgot' || guestMode === 'create') && <div className="form-group"><label htmlFor="student-pin" className="form-label"><ShieldCheck size={16}/> {kind === 'student' ? 'Student PIN' : guestMode === 'login' ? 'Guest PIN' : guestMode === 'create' ? 'Create your 6-digit PIN' : 'New 6-digit PIN'}</label>
                <div className="welcome-pin-field"><input id="student-pin" className="text-input player-name-input" type={showPin ? "text" : "password"} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ''))} required disabled={busy} placeholder="Enter your 6-digit PIN" autoComplete="off" data-lpignore="true" data-1p-ignore="true" />
                  <button type="button" className="welcome-pin-toggle" onClick={() => setShowPin(v => !v)} aria-label={showPin ? 'Hide PIN' : 'Show PIN'} aria-pressed={showPin}>{showPin ? <EyeOff size={20}/> : <Eye size={20}/>}</button>
                </div>
                {kind === 'guest' && guestMode === 'create' && <button type="button" className="landing-switch" onClick={() => { const value=String(Math.floor(100000+Math.random()*900000)); setPin(value); setShowPin(true); }}>Generate PIN</button>}
              </div>}
              {kind === 'guest' && (guestMode === 'create' || guestMode === 'forgot') && <div className="form-group"><label htmlFor="guest-dob" className="form-label">Date of Birth</label><input id="guest-dob" className="text-input player-name-input" type="date" value={dob} onChange={e=>setDob(e.target.value)} required disabled={busy} autoComplete="bday" /></div>}
              <p className="landing-form-note">{kind === 'guest' ? 'Use your name and 6-digit PIN to access the same account anytime. Keep your PIN private.' : 'Never share your PIN with anyone.'}</p>
              {error && <div className="form-error-msg" role="alert">{error}</div>}
              <button type="submit" className="btn btn-primary btn-welcome-start" disabled={busy}><span>{busy ? <><Spinner />Please wait…</> : kind === 'guest' && guestMode === 'create' ? 'Create Account' : kind === 'guest' && guestMode === 'forgot' ? 'Change PIN' : 'Login'}</span>{!busy && <ArrowRight size={20}/>}</button>
            </form>
            {kind === 'student' && <div className="landing-google-separator"><span>OR</span></div>}
            {kind === 'student' && <button type="button" className="landing-google-button" disabled={busy || googleBusy} onClick={async () => {
              setGoogleBusy(true); setError('');
              try { await signInWithGoogle(); }
              catch (err) { setError(err instanceof Error ? err.message : 'Google login unavailable'); setGoogleBusy(false); }
            }}><img src="/google-g.svg" alt="" width={20} height={20} className="landing-google-g"/>{googleBusy ? 'Opening Google…' : 'Continue with Google'}</button>}
            {kind === 'guest' ? <div className="landing-switch">
              {guestMode === 'login' ? <>
                <span>New to SkillType? </span><button type="button" disabled={busy} onClick={()=>{setGuestMode('create');setPin('');setDob('');setError('');}}>Create Account</button>
                <span> · </span><button type="button" disabled={busy} onClick={()=>{setGuestMode('forgot');setPin('');setDob('');setError('');}}>Forgot PIN?</button>
              </> : <><span>Already have an account? </span><button type="button" disabled={busy} onClick={()=>{setGuestMode('login');setPin('');setDob('');setError('');}}>Login</button></>}
            </div> : <div className="landing-switch">New here? <button type="button" disabled={busy} onClick={() => {setKind('guest');setGuestMode('login');setPin('');setError('');}}>Continue as Guest <ArrowRight size={14}/></button></div>}
            </>}
          </div>
    </div>}
  </div>;
};
export default WelcomeModal;
