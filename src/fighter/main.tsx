import { createRoot } from 'react-dom/client';
import '@fontsource/dela-gothic-one/latin-400.css';
import '@fontsource/chakra-petch/latin-500.css';
import '@fontsource/chakra-petch/latin-700.css';
import './style.css';
import App from './App';
import { clearActivePlayer, loadActivePlayer, STORAGE_KEY_ACTIVE_PLAYER } from '../utils/playerProfile';
import { validatePlayerSession } from '../utils/playerSession';
import { fullscreenWhenSideways } from '../utils/fullscreen';
import { leaveSessionEnd, sessionEndReason } from '../utils/sessionEnd';
import { FIGHTER_PATH, setNextGame } from '../utils/nextGame';

// Keeps the page exactly as tall as the space above a phone keyboard.
const fit = () => document.documentElement.style.setProperty('--vh', `${window.visualViewport?.height ?? window.innerHeight}px`);
fit();
window.visualViewport?.addEventListener('resize', fit);
window.addEventListener('resize', fit);

// The same login as the rest of SkillType. Without one, the home page asks for it and then returns here.
const account = loadActivePlayer();
const toLogin = () => {
  const room = new URLSearchParams(location.search).get('room') ?? '';
  // Only a friend's room invite reopens this game after the login.
  setNextGame(/^\d{5}$/.test(room) ? `${FIGHTER_PATH}?room=${room}` : null);
  location.replace('/?login=fighter');
};
if (!account && new URLSearchParams(location.search).has('room')) toLogin();
else if (!account) { fullscreenWhenSideways(); createRoot(document.getElementById('root')!).render(<App account={{ id: 'demo', name: 'Guest', createdAt: 0 }} demo />); }
else {
  const check = async () => {
    try { if (!(await validatePlayerSession(account))) { leaveSessionEnd(sessionEndReason(account)); clearActivePlayer(); toLogin(); } } catch { /* a network problem must not log the player out */ }
  };
  void check();
  window.setInterval(check, 30000);
  window.addEventListener('focus', () => void check());
  // Logged out or switched player in another tab.
  window.addEventListener('storage', e => { if (e.key === STORAGE_KEY_ACTIVE_PLAYER || e.key === null) location.reload(); });
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  fullscreenWhenSideways();
  createRoot(document.getElementById('root')!).render(<App account={account} />);
}
