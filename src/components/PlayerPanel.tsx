import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Menu, User, X } from 'lucide-react';
import { AdminProfile } from './AdminProfile';
import { GiftSlider } from './GiftSlider';
import { PlayerLinks } from './PlayerLinks';
import { TopAchievement } from './TopAchievement';
import { PlayerProfile } from '../utils/playerProfile';

interface PlayerPanelProps {
  activePlayer: PlayerProfile | null;
  onLogin: () => void;
  onChangePlayer: () => void;
  onHome: () => void;
  onOpenEvents: () => void;
}

/** Phones: player name, and a full-height drawer from the right with prizes, referral, events, logout and the admin profile. */
export const PlayerPanel: React.FC<PlayerPanelProps> = ({ activePlayer, onLogin, onChangePlayer, onHome, onOpenEvents }) => {
  const [open, setOpen] = useState(false);
  const openRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = openRef.current;
    closeRef.current?.focus();
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('keydown', escape);
      opener?.focus();
    };
  }, [open]);

  return (
    <div className="player-panel" aria-label="Player">
      <div className="stats-player-card">
        <div className="player-avatar-circle">
          <User size={18} />
        </div>
        <div className="player-meta-block">
          <div className="player-meta-name" title={activePlayer?.name || 'Free demo'}>
            {activePlayer?.name || 'Free demo'}
          </div>
        </div>
        <button type="button" ref={openRef} className="player-menu-button" onClick={() => setOpen(true)} aria-label="Open menu" aria-haspopup="dialog" aria-expanded={open}>
          <Menu size={24} aria-hidden="true" />
        </button>
      </div>
      {createPortal(
        <div className={`player-drawer-layer ${open ? 'is-open' : ''}`} onClick={() => setOpen(false)}>
          <aside className="player-drawer" role="dialog" aria-modal="true" aria-label="Menu" onClick={event => event.stopPropagation()}>
            <button type="button" ref={closeRef} className="player-menu-button" onClick={() => setOpen(false)} aria-label="Close menu">
              <X size={24} aria-hidden="true" />
            </button>
            <div className="leaderboard-reward-row menu-rewards">
              <TopAchievement />
              <GiftSlider />
            </div>
            <PlayerLinks
              player={activePlayer}
              asMenu
              onLogin={() => { setOpen(false); onLogin(); }}
              onLogout={() => { setOpen(false); onChangePlayer(); }}
              onHome={() => { setOpen(false); onHome(); }}
              onOpenEvents={() => { setOpen(false); onOpenEvents(); }}
            />
            <AdminProfile variant="card" />
          </aside>
        </div>,
        document.body
      )}
    </div>
  );
};
