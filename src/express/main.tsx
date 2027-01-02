import { createRoot } from 'react-dom/client';
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/baloo-2/devanagari-600.css';
import '@fontsource/baloo-2/devanagari-800.css';
import '@fontsource/noto-nastaliq-urdu/arabic-700.css';
import './style.css';
import App from './App';
import { fullscreenWhenSideways } from '../utils/fullscreen';
import { clearActivePlayer, loadActivePlayer, STORAGE_KEY_ACTIVE_PLAYER } from '../utils/playerProfile';
import { validatePlayerSession } from '../utils/playerSession';
import { leaveSessionEnd, sessionEndReason } from '../utils/sessionEnd';

// The same login as the rest of SkillType. Without one, the home page asks for it.
const account = loadActivePlayer();
const toLogin = () => location.replace('/?login=express');
if (!account) { fullscreenWhenSideways(); createRoot(document.getElementById('root')!).render(<App account={{ id: 'demo', name: 'Guest', createdAt: 0 }} demo />); }
else {
  const check = async () => {
    try { if (!(await validatePlayerSession(account))) { leaveSessionEnd(sessionEndReason(account)); clearActivePlayer(); toLogin(); } } catch { /* a network problem must not log the player out */ }
  };
  void check();
  window.setInterval(check, 30000);
  window.addEventListener('focus', () => void check());
  window.addEventListener('storage', e => { if (e.key === STORAGE_KEY_ACTIVE_PLAYER || e.key === null) location.reload(); });
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  fullscreenWhenSideways();
  createRoot(document.getElementById('root')!).render(<App account={account} />);
}
