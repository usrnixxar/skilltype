-- Student PINs are login secrets. Public roles may read every ranking column except the PIN.
REVOKE SELECT ON public.leaderboard FROM anon, authenticated;
GRANT SELECT (id, player_id, player_name, player_type, total_points, weekly_points, daily_points,
  best_wpm, best_accuracy, games_played, last_score, created_at, updated_at, last_played_at, week_id, day_id)
  ON public.leaderboard TO anon, authenticated;
