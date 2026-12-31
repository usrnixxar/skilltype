import { useCompetition } from '../context/CompetitionContext';
import { AdminProfile } from './AdminProfile';
import { GiftSlider } from './GiftSlider';
import { TopAchievement } from './TopAchievement';

/** Phones: rewards, last week's winner and admin profile above the rankings. */
export function LeaderboardRewards() {
  const { winner, loading, unavailable } = useCompetition();
  return <>
    <div className="leaderboard-reward-row">
      <TopAchievement />
      <GiftSlider />
    </div>
    <div className="leaderboard-winner-row">
      <section className="leaderboard-winner-card" aria-label="Last week winner">
        <span className="stat-card-label">LAST WEEK WINNER</span>
        <div className="last-week-winner-title">
          <span className="last-week-winner-trophy" aria-hidden="true">🏆</span>
          <strong className="last-week-winner-name">{winner?.name ?? (loading ? 'Loading…' : unavailable ? 'Temporarily unavailable' : 'No winner yet')}</strong>
          <span className="last-week-winner-trophy" aria-hidden="true">🏆</span>
        </div>
        <small>Highest points at Saturday close • IST</small>
      </section>
    </div>
    <div className="admin-profile-strip" aria-label="Admin profile">
      <AdminProfile variant="card" />
    </div>
  </>;
}
