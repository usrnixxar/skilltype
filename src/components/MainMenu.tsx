import React from 'react';
import { Difficulty, PersonalBest } from '../utils/storage';
import { useCompetition } from '../context/CompetitionContext';

interface MainMenuProps {
  onStartArcade: () => void;
  onOpenPractice: () => void;
  onOpenHowToPlay: () => void;
  onOpenRecords: () => void;
  onOpenSettings: () => void;
  difficulty: Difficulty;
  onChangeDifficulty: (diff: Difficulty) => void;
  currentBest: PersonalBest | null;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  onStartArcade,
  onOpenPractice,
  onOpenHowToPlay,
  onOpenRecords,
  onOpenSettings,
  difficulty,
  onChangeDifficulty,
  currentBest,
}) => {
  const { practiceOnly } = useCompetition();
  return (
    <div className="main-menu-overlay" role="region" aria-label="Main Menu">
      <div className="menu-container">
        {currentBest && (
          <div className="menu-best-banner">
            <span className="best-label"><span className="desktop-only">ARCADE RECORD ({difficulty.toUpperCase()}):</span><span className="mobile-only">BEST</span></span>
            <span className="best-score">{currentBest.score.toLocaleString()} pts</span>
            <span className="best-meta">• {currentBest.wpm} WPM • Wave {currentBest.wave}</span>
          </div>
        )}

        {practiceOnly && <p className="sunday-practice-note">Sunday practice • Points resume Monday 12:00 AM IST</p>}

        <div className="menu-text-row" role="radiogroup" aria-label="Difficulty Selection">
          {(['beginner', 'normal', 'expert'] as Difficulty[]).map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={difficulty === d}
              className="menu-text-btn"
              onClick={() => onChangeDifficulty(d)}
            >
              {d[0].toUpperCase() + d.slice(1)}
            </button>
          ))}
        </div>

        <button type="button" className="menu-text-btn menu-text-play" onClick={onStartArcade}>Play</button>
        <button type="button" className="menu-text-btn menu-text-practice" onClick={onOpenPractice}>Practice Mode</button>

        <div className="menu-text-row">
          <button type="button" className="menu-text-btn" onClick={onOpenHowToPlay}>How to Play</button>
          <button type="button" className="menu-text-btn" onClick={onOpenRecords}>Records</button>
          <button type="button" className="menu-text-btn" onClick={onOpenSettings}>Settings</button>
        </div>
      </div>
    </div>
  );
};
