-- Players who cleared 20 waves and claimed the headphone. A claim waits for the admin; after approval
-- everyone sees the poster in the Events popup until the admin stops it.
CREATE TABLE IF NOT EXISTS public.wave_winners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Inactive guest accounts are removed after a day. The claim stays, with the name and email of that moment.
  player_id uuid REFERENCES public.player_profiles(id) ON DELETE SET NULL,
  player_name text NOT NULL,
  player_kind text NOT NULL,
  email text,
  game_session_id text NOT NULL UNIQUE,
  waves integer NOT NULL CHECK (waves >= 20),
  score integer NOT NULL DEFAULT 0,
  wpm numeric NOT NULL DEFAULT 0,
  accuracy numeric NOT NULL DEFAULT 0,
  seconds integer NOT NULL DEFAULT 0,
  difficulty text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','ended','rejected')),
  claimed_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz
);
-- One claim per player can wait for a decision.
CREATE UNIQUE INDEX IF NOT EXISTS wave_winners_one_pending ON public.wave_winners(player_id) WHERE status = 'pending';
ALTER TABLE public.wave_winners ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wave_winners FROM anon, authenticated;
GRANT ALL ON public.wave_winners TO service_role;
-- The website reads only what is on an approved poster. Email, account type and player ID are never public.
GRANT SELECT (id, player_name, waves, status, decided_at) ON public.wave_winners TO anon, authenticated;
DROP POLICY IF EXISTS wave_winners_public_posters ON public.wave_winners;
CREATE POLICY wave_winners_public_posters ON public.wave_winners FOR SELECT TO anon, authenticated USING (status = 'approved');

CREATE OR REPLACE FUNCTION public.wave_prize(p_hash text, p_action text, p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_player public.player_profiles;
  v_row public.wave_winners;
  v_session text := p_payload->>'gameSessionId';
  v_status text := p_payload->>'status';
BEGIN
  SELECT p.* INTO v_player FROM public.player_sessions s JOIN public.player_profiles p ON p.id = s.player_id
  WHERE s.token_hash = p_hash AND s.expires_at > statement_timestamp();
  IF NOT FOUND THEN RAISE EXCEPTION 'Please log in again' USING ERRCODE = '28000'; END IF;

  IF p_action = 'mine' THEN
    SELECT * INTO v_row FROM public.wave_winners WHERE player_id = v_player.id AND status = 'pending';
    RETURN jsonb_build_object('claim', CASE WHEN FOUND THEN jsonb_build_object('id', v_row.id, 'name', v_row.player_name, 'waves', v_row.waves) END);
  END IF;

  IF p_action = 'claim' THEN
    IF v_session IS NULL OR v_session !~ '^[A-Za-z0-9_-]{1,128}$'
      OR coalesce((p_payload->>'wave')::integer, 0) NOT BETWEEN 20 AND 1000
      OR coalesce((p_payload->>'seconds')::integer, 0) NOT BETWEEN 60 AND 86400
      OR coalesce((p_payload->>'score')::integer, -1) NOT BETWEEN 0 AND 10000000
      OR coalesce((p_payload->>'wpm')::numeric, -1) NOT BETWEEN 0 AND 400
      OR coalesce((p_payload->>'accuracy')::numeric, -1) NOT BETWEEN 0 AND 100 THEN
      RAISE EXCEPTION 'This game cannot be claimed' USING ERRCODE = '22023';
    END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended(v_player.id::text, 2));
    SELECT * INTO v_row FROM public.wave_winners WHERE game_session_id = v_session;
    IF FOUND AND v_row.player_id IS DISTINCT FROM v_player.id THEN
      RAISE EXCEPTION 'This game cannot be claimed' USING ERRCODE = '22023';
    END IF;
    IF NOT FOUND THEN
      SELECT * INTO v_row FROM public.wave_winners WHERE player_id = v_player.id AND status = 'pending';
    END IF;
    IF v_row.id IS NULL THEN
      INSERT INTO public.wave_winners(player_id, player_name, player_kind, email, game_session_id, waves, score, wpm, accuracy, seconds, difficulty)
      VALUES (v_player.id, v_player.name, v_player.kind,
        (SELECT g.email FROM public.guest_credentials g WHERE g.player_id = v_player.id LIMIT 1),
        v_session, (p_payload->>'wave')::integer, (p_payload->>'score')::integer, (p_payload->>'wpm')::numeric,
        (p_payload->>'accuracy')::numeric, (p_payload->>'seconds')::integer, left(coalesce(p_payload->>'difficulty', ''), 20))
      RETURNING * INTO v_row;
    END IF;
    RETURN jsonb_build_object('claim', jsonb_build_object('id', v_row.id, 'name', v_row.player_name, 'waves', v_row.waves));
  END IF;

  -- Everything below is for the admin.
  IF v_player.id <> '5c99b1c8-e130-4c27-a750-88e35362c581'::uuid THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
  END IF;
  IF p_action = 'list' THEN
    -- savedScore is the score that the server stored when the game ended; it is empty while the game runs.
    RETURN jsonb_build_object('winners', (SELECT coalesce(jsonb_agg(to_jsonb(w) ORDER BY (w.status = 'pending') DESC, w.claimed_at DESC), '[]'::jsonb)
      FROM (SELECT w.*, (SELECT g.score FROM public.game_sessions g WHERE g.session_id = w.game_session_id AND g.player_id = w.player_id::text) AS saved_score
        FROM public.wave_winners w ORDER BY (w.status = 'pending') DESC, w.claimed_at DESC LIMIT 200) w));
  END IF;
  IF p_action = 'decide' THEN
    IF v_status IS NULL OR v_status NOT IN ('approved','ended','rejected') THEN RAISE EXCEPTION 'Unknown decision' USING ERRCODE = '22023'; END IF;
    UPDATE public.wave_winners SET status = v_status, decided_at = now() WHERE id = (p_payload->>'id')::uuid RETURNING * INTO v_row;
    IF NOT FOUND THEN RAISE EXCEPTION 'This winner is not in the list any more' USING ERRCODE = '22023'; END IF;
    INSERT INTO public.admin_action_log(action, target_id) VALUES ('wave-winner-' || v_status, v_row.id::text);
    RETURN jsonb_build_object('winner', to_jsonb(v_row));
  END IF;
  IF p_action = 'remove' THEN
    DELETE FROM public.wave_winners WHERE id = (p_payload->>'id')::uuid RETURNING * INTO v_row;
    IF FOUND THEN INSERT INTO public.admin_action_log(action, target_id) VALUES ('wave-winner-removed', v_row.id::text); END IF;
    RETURN jsonb_build_object('removed', true);
  END IF;
  RAISE EXCEPTION 'Unknown action' USING ERRCODE = '22023';
END;
$$;
REVOKE ALL ON FUNCTION public.wave_prize(text, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wave_prize(text, text, jsonb) TO service_role;
