import { useState } from 'react';
import { LoadingScreen, leaveFor } from './Loading';
import { PlayerProfile } from '../utils/playerProfile';
import { FIGHTER_PATH } from '../utils/nextGame';
import { referralUrl } from '../utils/referral';

interface PlayerLinksProps {
  player: PlayerProfile | null;
  onLogin: () => void;
  onLogout: () => void;
  onHome: () => void;
  onOpenEvents: () => void;
  /** Phone menu: the name is already in the bar, and Logout goes last. */
  asMenu?: boolean;
}

/** Name, logout, referral and events as plain links: in the game corner on desktop, in the top bar menu on phones. */
export function PlayerLinks({ player, onLogin, onLogout, onHome, onOpenEvents, asMenu = false }: PlayerLinksProps) {
  const [copied, setCopied] = useState(false);
  const [opening, setOpening] = useState(false);
  if (!player) return <nav className="player-links" aria-label="Player"><span className="player-links-name">Free demo</span><button type="button" onClick={onHome}>Home</button><button type="button" onClick={onLogin}>Log in</button></nav>;
  const refer = async () => {
    const url = referralUrl(player);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch { window.prompt('Copy your invitation link:', url); }
  };
  const logout = <button type="button" onClick={onLogout}>Logout</button>;
  return (
    <nav className="player-links" aria-label="Player">
      {!asMenu && <span className="player-links-name" title={player.name}>{player.name}</span>}
      {!asMenu && logout}
      <button type="button" onClick={onHome}>Home</button>
      <button type="button" onClick={() => { setOpening(true); leaveFor(FIGHTER_PATH); }}>Typing Fighter</button>
      {opening && <LoadingScreen label="Opening Typing Fighter…" show="page" />}
      <button type="button" onClick={() => void refer()} title="Copy invitation link" aria-live="polite">{copied ? 'Link copied!' : 'Refer and win'}</button>
      <button type="button" onClick={onOpenEvents} aria-haspopup="dialog">Events</button>
      {asMenu && logout}
    </nav>
  );
}
