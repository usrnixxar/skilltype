-- The leaderboard shows every player's full name. Login and score saving still call
-- this function, so it now returns the name without hiding letters.
CREATE OR REPLACE FUNCTION public.mask_player_name(p_name text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT trim(p_name);
$$;

UPDATE public.leaderboard l SET player_name = p.name
FROM public.player_profiles p
WHERE p.id::text = l.player_id AND l.player_name LIKE '%*%' AND p.name NOT LIKE '%*%';
