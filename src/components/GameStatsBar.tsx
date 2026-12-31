import React from 'react';
import { Pause } from 'lucide-react';
import { GameStats } from '../game/types';
import { getTargetWPM } from '../game/WaveManager';
import { GameMode } from '../utils/storage';
import { formatAccuracy, formatTimer, formatWpm } from '../utils/statsFormat';

interface GameStatsBarProps {
  stats: GameStats;
  mode: GameMode;
  practiceTimedMs: number;
  isRelaxed: boolean;
  onPause: () => void;
}

/** One-line in-game stats at the top of the game. Desktop adds streak and key counts. */
export const GameStatsBar: React.FC<GameStatsBarProps> = ({
  stats, mode, practiceTimedMs, isRelaxed, onPause,
}) => {
  const timed = mode === 'practice' && practiceTimedMs > 0;
  const relaxed = mode === 'practice' && isRelaxed;
  return (
    <div className="game-stats-bar" role="group" aria-label="Live game stats">
      <span><b>{stats.score.toLocaleString()}</b> pts</span>
      {timed
        ? <span>Time <b>{formatTimer(practiceTimedMs)}</b></span>
        : <span>{relaxed ? <b>Relaxed</b> : <>Wave <b>{stats.wave}</b></>}</span>}
      <span aria-label={`Combo multiplier ${stats.multiplier}`}><span className="desktop-only">Combo </span><b>x{stats.multiplier}</b><span className="desktop-only"> ({stats.comboStreak} streak)</span></span>
      <span>Acc <b>{formatAccuracy(stats)}</b><span className="desktop-only"> ({stats.correctKeystrokes} correct / {stats.incorrectKeystrokes} miss)</span></span>
      <span>WPM <b>{formatWpm(stats)}</b>/{stats.targetWpm ?? getTargetWPM(stats.wave)}</span>
      <button type="button" onClick={onPause} aria-label="Pause game"><Pause size={18} /></button>
    </div>
  );
};
