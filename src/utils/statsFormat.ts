import { GameStats } from '../game/types';

export function formatAccuracy(stats: GameStats): string {
  const total = stats.correctKeystrokes + stats.incorrectKeystrokes;
  return total > 0 ? `${Math.round((stats.correctKeystrokes / total) * 100)}%` : '—';
}

export function formatWpm(stats: GameStats): string {
  const minutes = stats.activePlayTimeMs / 60000;
  return minutes > 0.05 && stats.correctKeystrokes > 0
    ? `${Math.round(stats.correctKeystrokes / 5 / minutes)}`
    : '—';
}

export function formatTimer(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
