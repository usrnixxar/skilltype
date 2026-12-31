-- Google players choose their public player name once, after their first login.
-- Apply this before deploying the player-session Edge Function.
ALTER TABLE public.google_player_accounts
  ADD COLUMN IF NOT EXISTS name_confirmed boolean NOT NULL DEFAULT false;

-- Guests stay masked on the leaderboard, except Google players who chose their public name.
CREATE OR REPLACE FUNCTION public.submit_session_score(p_hash text, p_session_id text, p_score integer, p_wpm numeric, p_accuracy numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE
  v_profile public.player_profiles;
  v_display_name text;
  v_result jsonb;
BEGIN
  SELECT p.*
  INTO v_profile
  FROM public.player_sessions s
  JOIN public.player_profiles p ON p.id = s.player_id
  WHERE s.token_hash = p_hash
    AND s.expires_at > now()
  FOR UPDATE OF s;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Please log in again' USING ERRCODE = '28000';
  END IF;

  IF v_profile.kind = 'student'
     AND NOT EXISTS (
       SELECT 1 FROM public.student_codes
       WHERE pin = v_profile.pin AND enabled
     ) THEN
    RAISE EXCEPTION 'Please contact your teacher' USING ERRCODE = '28000';
  END IF;

  v_display_name := case
    when v_profile.kind = 'guest' and not exists (
      select 1 from public.google_player_accounts g
      where g.player_id = v_profile.id and g.name_confirmed
    ) then public.mask_player_name(v_profile.name)
    else v_profile.name
  end;

  v_result := public.submit_game_score(
    p_session_id,
    v_profile.id::text,
    v_display_name,
    p_score,
    p_wpm,
    p_accuracy
  );

  UPDATE public.leaderboard
  SET player_type = v_profile.kind,
      player_name = v_display_name,
      student_pin = CASE WHEN v_profile.kind = 'student' THEN v_profile.pin ELSE NULL END
  WHERE player_id = v_profile.id::text;

  RETURN v_result - 'record';
END;
$function$;
