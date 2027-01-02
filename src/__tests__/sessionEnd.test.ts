import { describe, expect, it } from 'vitest';
import { sessionEndReason } from '../utils/sessionEnd';

const DAY = 24 * 60 * 60 * 1000, player = { id: 'a', name: 'Nisar', createdAt: 0 };
describe('why a login ended', () => {
  it('is a newer login while the 30 days are not over', () => expect(sessionEndReason({ ...player, loginAt: 1 * DAY }, 20 * DAY)).toBe('replaced'));
  it('is the time limit after 30 days', () => expect(sessionEndReason({ ...player, loginAt: 1 * DAY }, 32 * DAY)).toBe('expired'));
  it('is a newer login when the login time is unknown', () => expect(sessionEndReason(player)).toBe('replaced'));
});
