import React from 'react';
import { User, UserCheck } from 'lucide-react';
import { ReferralCard } from './ReferralCard';
import { PlayerProfile } from '../utils/playerProfile';

interface PlayerPanelProps {
  activePlayer: PlayerProfile | null;
  onChangePlayer: () => void;
}

/** Player identity, logout and referral. Live game stats are in GameStatsBar. */
export const PlayerPanel: React.FC<PlayerPanelProps> = ({ activePlayer, onChangePlayer }) => (
  <div className="player-panel" aria-label="Player">
    <div className="stats-player-card">
      <div className="player-avatar-circle">
        <User size={18} />
      </div>
      <div className="player-meta-block">
        <div className="player-meta-label">{activePlayer?.kind === 'student' ? 'Student' : 'Not a student'}</div>
        <div className="player-meta-name" title={activePlayer?.name || 'Enter Name'}>
          {activePlayer?.name || 'Enter Name'}
        </div>
      </div>
      <button
        type="button"
        className="btn-change-player"
        onClick={onChangePlayer}
        title="Log out to change player"
        aria-label="Logout"
      >
        <UserCheck size={13} />
        <span>Logout</span>
      </button>
    </div>
    <ReferralCard player={activePlayer} />
  </div>
);
