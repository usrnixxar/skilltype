import React, { useState } from 'react';
import { X, Sliders } from 'lucide-react';
import { showProgress } from '../site/header';
import { loadProgress, storeProgress } from '../utils/progress';
import { UserSettings } from '../utils/storage';
import soundEngine from '../audio/SoundEngine';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onUpdateSettings: (newSettings: Partial<UserSettings>) => void;
  /** Opened from the menu of the website: with the daily goal. */
  site?: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  site = false,
}) => {
  const [goal, setGoal] = useState(() => loadProgress().goal);
  if (!isOpen) return null;

  const handleSfxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    soundEngine.setSfxVolume(val);
    onUpdateSettings({ sfxVolume: val });
  };

  const handleMusicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    soundEngine.setMusicVolume(val);
    onUpdateSettings({ musicVolume: val });
  };

  const handleMuteToggle = () => {
    const nextMuted = !settings.isMuted;
    soundEngine.setMuted(nextMuted);
    onUpdateSettings({ isMuted: nextMuted });
  };

  const handleReducedMotionToggle = () => {
    onUpdateSettings({ reducedMotion: !settings.reducedMotion });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div className="modal-panel settings-panel">
        <div className="modal-header">
          <div className="modal-title-row">
            <Sliders size={22} className="text-cyan" />
            <h2 id="settings-title" className="modal-title">{site ? 'Settings' : 'Audio & Visual Settings'}</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close Settings">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {site && <>
            <div className="setting-row setting-toggle-row">
              <label className="setting-info" htmlFor="site-goal"><span className="setting-name">Daily goal</span><span className="setting-desc">How long you want to type every day</span></label>
              <select id="site-goal" value={goal} onChange={e => { const minutes = +e.target.value; setGoal(minutes); storeProgress({ ...loadProgress(), goal: minutes }); showProgress(); }}>{[5, 10, 15, 30, 60].map(m => <option key={m} value={m}>{m} minutes</option>)}</select>
            </div>
            <h3 className="site-settings-part">Cosmic Keys</h3>
          </>}
          {/* 1. Master Audio Mute */}
          <div className="setting-row setting-toggle-row">
            <div className="setting-info">
              <span className="setting-name">Master Mute</span>
              <span className="setting-desc">Silence all synthesized lasers, impacts, and background music</span>
            </div>
            <button
              className={`toggle-switch ${settings.isMuted ? 'active' : ''}`}
              onClick={handleMuteToggle}
              role="switch"
              aria-checked={settings.isMuted}
              aria-label="Toggle Master Audio Mute"
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          {/* 2. SFX Volume */}
          <div className="setting-row">
            <div className="setting-slider-header">
              <div className="setting-info">
                <span className="setting-name">Sound Effects Volume</span>
                <span className="setting-desc">Laser fire, explosions, and keystroke blips</span>
              </div>
              <span className="setting-value-badge">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.sfxVolume}
              onChange={handleSfxChange}
              disabled={settings.isMuted}
              className="settings-slider"
              aria-label="Sound Effects Volume"
            />
          </div>

          {/* 3. Background Music Volume */}
          <div className="setting-row">
            <div className="setting-slider-header">
              <div className="setting-info">
                <span className="setting-name">Background Music</span>
                <span className="setting-desc">Typing Flow ambient soundtrack</span>
              </div>
              <span className="setting-value-badge">
                {Math.round(settings.musicVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.musicVolume}
              onChange={handleMusicChange}
              disabled={settings.isMuted}
              className="settings-slider"
              aria-label="Background Music Volume"
            />
          </div>

          {/* 4. Reduced Motion */}
          <div className="setting-row setting-toggle-row">
            <div className="setting-info">
              <span className="setting-name">Reduced Motion</span>
              <span className="setting-desc">
                Disables screen shake, minimizes particle counts, and calms starfield parallax
              </span>
            </div>
            <button
              className={`toggle-switch ${settings.reducedMotion ? 'active' : ''}`}
              onClick={handleReducedMotionToggle}
              role="switch"
              aria-checked={settings.reducedMotion}
              aria-label="Toggle Reduced Motion"
            >
              <span className="toggle-thumb" />
            </button>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-primary" onClick={onClose}>
            Save & Close
          </button>
        </div>
      </div>
    </div>
  );
};
