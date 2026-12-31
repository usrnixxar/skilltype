import React from 'react';
import { Pause } from 'lucide-react';
import { GameStats } from '../game/types';
import { getTargetWPM } from '../game/WaveManager';
import { GameMode } from '../utils/storage';
import { formatAccuracy, formatTimer, formatWpm } from '../utils/statsFormat';

interface MobileStatsBarProps {
  stats: GameStats;
  mode: GameMode;
  practiceTimedMs: number;
  isRelaxed: boolean;
  onPause: () => void;
}

/** One-line in-game stats for phones. Hidden by CSS on the desktop layout. */
export const MobileStatsBar: React.FC<MobileStatsBarProps> = ({
  stats, mode, practiceTimedMs, isRelaxed, onPause,
}) => {
  const timed = mode === 'practice' && practiceTimedMs > 0;
  const relaxed = mode === 'practice' && isRelaxed;
  return (
    <div className="mobile-stats-bar" role="group" aria-label="Live game stats">
      <span><b>{stats.score.toLocaleString()}</b> pts</span>
      {timed
        ? <span>Time <b>{formatTimer(practiceTimedMs)}</b></span>
        : <span>{relaxed ? <b>Relaxed</b> : <>Wave <b>{stats.wave}</b></>}</span>}
      <span aria-label={`Combo multiplier ${stats.multiplier}`}><b>x{stats.multiplier}</b></span>
      <span>Acc <b>{formatAccuracy(stats)}</b></span>
      <span>WPM <b>{formatWpm(stats)}</b>/{stats.targetWpm ?? getTargetWPM(stats.wave)}</span>
      <button type="button" onClick={onPause} aria-label="Pause game"><Pause size={18} /></button>
    </div>
  );
};
