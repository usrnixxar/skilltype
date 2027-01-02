import { Spinner } from './Loading';
import { useCompetition } from '../context/CompetitionContext';

/** Phones: last week's winner above the rankings. */
export function LeaderboardRewards() {
  const { winner, loading, unavailable } = useCompetition();
  return (
    <div className="leaderboard-winner-row">
      <section className="leaderboard-winner-card" aria-label="Last week winner">
        <span className="stat-card-label">LAST WEEK WINNER</span>
        <div className="last-week-winner-title">
          <span className="last-week-winner-trophy" aria-hidden="true">🏆</span>
          <strong className="last-week-winner-name">{winner?.name ?? (loading ? <><Spinner />Loading…</> : unavailable ? 'Temporarily unavailable' : 'No winner yet')}</strong>
          <span className="last-week-winner-trophy" aria-hidden="true">🏆</span>
        </div>
        <small>Highest points at Saturday close • IST</small>
      </section>
    </div>
  );
}
