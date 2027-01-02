import type { Look } from './art/fighter';

/** The fighter is chosen here; the name comes from the SkillType account. */
export interface Profile { look: Look; name: string }
export interface Save { look: Look | null; soloBest: number; soloLevel: number; botLevel: number; wins: number; losses: number; sfx: number; music: number; shake: boolean; softKeys: boolean }
const EMPTY: Save = { look: null, soloBest: 0, soloLevel: 0, botLevel: 1, wins: 0, losses: 0, sfx: 70, music: 35, shake: true, softKeys: true };
// Progress is kept per account, so two students on one computer do not share it.
const key = (playerId: string) => `typing-fighter:${playerId}`;

export function loadSave(playerId: string): Save {
  try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(key(playerId)) || '{}') }; } catch { return { ...EMPTY }; }
}
export function storeSave(playerId: string, s: Save) { try { localStorage.setItem(key(playerId), JSON.stringify(s)); } catch { /* private mode: play on without saving */ } }

// Same rules as SkillType: no abuse, and no name that is only a sacred name. Repeated letters count once.
const ABUSE = 'fuck|fuk(er|ing)|motherf|bitch|ashole|cunt|porn|pusy|blowjob|whore|chutiy|chutia|chotiya|madarcho|madrcho|mdrcho|b(e|a)?he?ncho|benchod|bhosd|bhosad|bosdi|betichod|haramza|haramkh';
const ABUSE_WORD = 'sex|sexy|dick|cock|penis|vagina|bobs|bastard|nude|rape|rapist|slut|sluty|niger|niga|chut|chod|choda|chodu|gand|gandu|lund|laude?|lauda|lavda|lavde|lawda|loda|lodu|rand|randi|randy|harami|kamina|kuta|kutiya|suar|bsdk|bkl|mkc|jhant|chinal|hijra|chaka|bhadwa|bhadva|bhadwe';
const SACRED = 'alah|alahu|khuda|rab|rasul|rasol|rasulalah|rasululah|nabi|m[ou]ham?[ae]?m?[ae]d|mohamd|muhamd|mohmad|muhmad|god|gods|jesus|christ|yesu|yeshu|jehovah|yahweh|bhagwan|bhagvan|ishwar|parmeshwar|parmatma|ram|rama|raam|krishna|krishn|kanhaiya|shiv|shiva|mahadev|mahakal|bholenath|shankar|vishnu|brahma|narayan|ganesh|ganesha|ganpati|hanuman|bajrangbali|bajrang|durga|kali|lakshmi|laxmi|saraswati|parvati|sita|radha|jaganath|budha|budh|mahavir|waheguru|wahguru|nanak|alakh';
const TITLE = 'shri|shre|shree|sri|siya|jai|jay|lord|prophet|hazrat|hazrath|paigambar|baba|ma|maa|mata|devi|dev|ji|gautam|guru|bali|akbar|holy|saw|pbuh|the|is|al|o|son|of';

/** The name other players see: abusive names and names that are only a sacred name are hidden, as on the leaderboard. */
export function publicName(raw: string): string {
  const name = raw.replace(/[^\p{L}\p{M}\p{N} ._'-]/gu, '').trim().replace(/\s+/g, ' ').slice(0, 25);
  if (!name) return 'Player';
  for (const one of ['i', 'l']) {
    const digit: Record<string, string> = { '1': one, '0': 'o', '3': 'e', '4': 'a', '5': 's', '7': 't' };
    const text = name.toLowerCase().split(/[\s_.-]+/)
      .map(w => w.replace(/^\d+|\d+$/g, '').replace(/[013457]/g, d => digit[d]).replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1')).filter(Boolean).join(' ');
    const has = (re: string) => new RegExp(re).test(text);
    if (has(ABUSE) || has(`\\b(${ABUSE_WORD})\\b`) || new RegExp(`^(${ABUSE})`).test(text.replace(/ /g, ''))) return 'Hidden name';
    if (has(`\\b(${SACRED})\\b`) && has(`^((${SACRED}|${TITLE})( |$))+$`)) return 'Hidden name';
  }
  return name;
}
