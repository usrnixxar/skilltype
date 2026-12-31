-- Names on the public leaderboard: abusive names and names that are only a sacred name are
-- shown as "Hidden name". The real name stays in player_profiles, where the admin can see it.
CREATE OR REPLACE FUNCTION public.safe_player_name(p_name text) RETURNS text
LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
DECLARE
  c_hidden constant text := 'Hidden name';
  -- Letters are written without repeats, as the name is compared ("kutta" is "kuta").
  -- Unmistakable abuse, found even inside a longer word or split by spaces.
  c_abuse_anywhere constant text := 'fuck|fuk(er|ing)|motherf|bitch|ashole|cunt|porn|pusy|blowjob|whore|chutiy|chutia|madarcho|madrcho|mdrcho|b(e|a)?he?ncho|benchod|bhosd|bhosad|bosdi|betichod|haramza|haramkh';
  -- Short or ambiguous words count only on their own, so Gandhi, Randhir or Dikshit stay visible.
  c_abuse_word constant text := 'sex|sexy|dick|cock|penis|vagina|bobs|bastard|nude|rape|rapist|slut|sluty|niger|niga|chut|chotiya|chod|choda|chodu|gand|gandu|lund|laude?|lauda|lavda|lavde|lawda|loda|lodu|rand|randi|randy|harami|kamina|kuta|kutiya|suar|bsdk|bkl|mkc|jhant|chinal|hijra|chaka|bhadwa|bhadva|bhadwe';
  c_sacred constant text := 'alah|alahu|khuda|rab|rasul|rasol|rasulalah|rasululah|nabi|m[ou]ham?[ae]?m?[ae]d|mohamd|muhamd|mohmad|muhmad|god|gods|jesus|christ|yesu|yeshu|jehovah|yahweh|bhagwan|bhagvan|ishwar|parmeshwar|parmatma|ram|rama|raam|krishna|krishn|kanhaiya|shiv|shiva|mahadev|mahakal|bholenath|shankar|vishnu|brahma|narayan|ganesh|ganesha|ganpati|hanuman|bajrangbali|bajrang|durga|kali|lakshmi|laxmi|saraswati|parvati|sita|radha|jaganath|budha|budh|mahavir|waheguru|wahguru|nanak|alakh';
  c_title constant text := 'shri|shre|shree|sri|siya|jai|jay|lord|prophet|hazrat|hazrath|paigambar|baba|ma|maa|mata|devi|dev|ji|gautam|guru|bali|akbar|holy|saw|pbuh|the|is|al|o|son|of';
  v_raw text := lower(trim(coalesce(p_name, '')));
  v_words text[] := '{}';
  v_word text;
  v_one text;
  v_text text;
BEGIN
  IF p_name IS NULL THEN RETURN NULL; END IF;
  -- Whole names written in Hindi, Urdu or Arabic script.
  IF v_raw ~ '(^|\s)(अल्लाह|الله|اللہ)(\s|$)'
     OR v_raw ~ '^(मोहम्मद|मुहम्मद|राम|श्री राम|कृष्ण|कृष्णा|शिव|महादेव|गणेश|हनुमान|दुर्गा|भगवान|खुदा|यीशु|محمد|خدا|رسول)$' THEN RETURN c_hidden; END IF;

  -- "Al1ah_786" and "f.u.c.k" become plain letters; repeated letters count once.
  FOREACH v_one IN ARRAY ARRAY['i','l'] LOOP
    v_words := '{}';
    FOREACH v_word IN ARRAY regexp_split_to_array(v_raw, '[\s_.\-]+') LOOP
      v_word := regexp_replace(v_word, '^[0-9]+|[0-9]+$', '', 'g');
      v_word := translate(v_word, '1!03457@$', v_one || v_one || 'oeastas');
      v_word := regexp_replace(regexp_replace(v_word, '[^a-z]', '', 'g'), '(.)\1+', '\1', 'g');
      IF v_word <> '' THEN v_words := v_words || v_word; END IF;
    END LOOP;
    v_text := array_to_string(v_words, ' ');
    CONTINUE WHEN v_text = '';

    IF v_text ~ ('(' || c_abuse_anywhere || ')') OR v_text ~ ('\m(' || c_abuse_word || ')\M') OR v_text ~ '^(mc|bc)( (mc|bc))*$'
       OR replace(v_text, ' ', '') ~ ('^(' || c_abuse_anywhere || ')') THEN RETURN c_hidden; END IF;
    -- "Allah" on its own or beside other words, except in real names such as Allah Rakha.
    IF v_text ~ '\malah\M' AND v_text !~ '\malah (rakha|rakhi|dita|bux|baksh|bakhsh|wasaya)\M' THEN RETURN c_hidden; END IF;
    -- Only sacred names and titles: "Mohammad", "Shri Ram". "Mohammad Arman" and "Krishna Kumar" stay.
    IF v_text ~ ('\m(' || c_sacred || ')\M') AND v_text ~ ('^((' || c_sacred || '|' || c_title || ')( |$))+$') THEN RETURN c_hidden; END IF;
  END LOOP;
  RETURN trim(p_name);
END;
$$;
REVOKE ALL ON FUNCTION public.safe_player_name(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.safe_player_name(text) TO service_role;

-- Every path that writes a leaderboard name goes through this one check.
CREATE OR REPLACE FUNCTION public.apply_safe_player_name() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.player_name := public.safe_player_name(NEW.player_name);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS safe_leaderboard_name ON public.leaderboard;
CREATE TRIGGER safe_leaderboard_name BEFORE INSERT OR UPDATE OF player_name ON public.leaderboard
  FOR EACH ROW EXECUTE FUNCTION public.apply_safe_player_name();
UPDATE public.leaderboard SET player_name = player_name WHERE player_name <> public.safe_player_name(player_name);
