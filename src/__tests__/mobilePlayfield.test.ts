import { describe, expect, it } from 'vitest';
import { EnemyManager } from '../game/EnemyManager';
import { ALL_CATEGORIES } from '../data/wordLists';

const secondsToBreach = (height: number, fallScale: number) => {
  const manager = new EnemyManager();
  manager.spawnEnemy('scout', ALL_CATEGORIES.common, 'normal', 400, height);
  let steps = 0;
  while (manager.update(0.01, 400, height - 85, fallScale).length === 0) steps++;
  return steps / 100;
};

describe('Phone playfield', () => {
  it('keeps the same reaction time when the keyboard shrinks the playfield', () => {
    const scale = (396 - 85 + 40) / (624 - 85 + 40);
    expect(secondsToBreach(396, scale)).toBeCloseTo(secondsToBreach(624, 1), 1);
  });

  it('keeps enemies at the same relative height on resize', () => {
    const manager = new EnemyManager();
    const enemy = manager.spawnEnemy('scout', ALL_CATEGORIES.common, 'normal', 400, 624)!;
    enemy.y = 500;
    manager.rescale(1, 0.5);
    expect(enemy.y).toBe(250);
    expect(manager.update(0, 400, 270)).toHaveLength(0);
  });
});
