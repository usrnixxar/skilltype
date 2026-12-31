import { handleCors, parseQueryParams, sendJsonResponse } from './lib/utils.js';
import { getWeeklyLeaderboard, getDailyLeaderboard } from './lib/db.js';

export default async function handler(req, res) {
  if (handleCors(req, res)) return;

  if (req.method !== 'GET') {
    return sendJsonResponse(res, 405, { error: 'Method Not Allowed' });
  }

  try {
    const query = parseQueryParams(req);
    const playerId = query.playerId || null;
    const type = query.type || 'weekly';
    const weekId = query.weekId || null;
    const dayId = query.dayId || null;

    let leaderboardData;
    if (type === 'daily') {
      leaderboardData = await getDailyLeaderboard(playerId, dayId);
    } else {
      leaderboardData = await getWeeklyLeaderboard(playerId, weekId);
    }

    // Only the global Top 10 are public. Return at most one additional
    // record: the requesting player's own rank, never other lower-ranked users.
    const safeEntries = (leaderboardData.entries || [])
      .filter((entry) => entry.playerId !== '5c99b1c8-e130-4c27-a750-88e35362c581' &&
        entry.player_id !== '5c99b1c8-e130-4c27-a750-88e35362c581')
      .sort((a, b) => Number(a.rank) - Number(b.rank))
      .map((entry, index) => ({ ...entry, rank: index + 1 }));
    const ownRank = playerId
      ? safeEntries.find((entry) => entry.playerId === playerId || entry.player_id === playerId) || null
      : null;

    return sendJsonResponse(res, 200, {
      ...leaderboardData,
      entries: safeEntries.slice(0, 10),
      totalEligible: safeEntries.length,
      playerRank: ownRank,
    });
  } catch (error) {
    console.error('[API /api/leaderboard Error]:', error);
    return sendJsonResponse(res, error.statusCode || 500, {
      error: error.message || 'Failed to fetch leaderboard data',
    });
  }
}
