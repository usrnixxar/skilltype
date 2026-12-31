import { useState } from 'react';
import { PlayerProfile } from '../utils/playerProfile';
import { referralUrl } from '../utils/referral';

interface PlayerLinksProps {
  player: PlayerProfile | null;
  onLogout: () => void;
  onOpenEvents: () => void;
}

/** Desktop: name, logout, referral and events as plain links in the corner of the game. */
export function PlayerLinks({ player, onLogout, onOpenEvents }: PlayerLinksProps) {
  const [copied, setCopied] = useState(false);
  if (!player) return null;
  const refer = async () => {
    const url = referralUrl(player);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch { window.prompt('Copy your invitation link:', url); }
  };
  return (
    <nav className="player-links" aria-label="Player">
      <span className="player-links-name" title={`${player.name}, ${player.kind === 'student' ? 'Student' : 'Not a student'}`}>{player.name}</span>
      <button type="button" onClick={onLogout}>Logout</button>
      <button type="button" onClick={() => void refer()} title="Copy invitation link" aria-live="polite">{copied ? 'Link copied!' : 'Refer and win'}</button>
      <button type="button" onClick={onOpenEvents} aria-haspopup="dialog">Events</button>
    </nav>
  );
}
