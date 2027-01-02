import type { Lang } from './words';

/** One key press. `part` is the piece of the word it belongs to, so the word can be coloured as it is typed. */
export interface Stroke { key: string; glyph: string; part: number }
export type Layout = 'qwerty' | 'kruti' | 'inscript' | 'phonetic' | 'pad';
export interface Typed { parts: string[]; strokes: Stroke[] }

const pairs = (s: string) => Object.fromEntries(s.trim().split(/\s+/).map(p => { const c = [...p]; return [c[0], c.slice(1).join('')]; })) as Record<string, string>;

// Standard InScript for Hindi, and CRULP Phonetic v1.1 for Urdu, on a US keyboard.
export const INSCRIPT = pairs(`अD आE इF ईR उG ऊT एS ऐW ओA औQ कk खK गi घI च; छ: जp झP ञ} ट' ठ" ड[ ढ{ णC तl थL दo धO नv पh फH बy भY मc य/ रj लn वb शM ष< सm हu ाe िf ीr ुg ूt ेs ैw ोa ौq ्d ंx ़]`);
export const PHONETIC = pairs('اa آA بb پp تt ٹT ثC جj چc حh خK دd ڈD ذZ رr ڑR زz ژX سs شx صS ضJ طv ظV عe غG فf قq کk گg لl مm نn ںN وw ہo ھH ءu ئU یi ےy');

// Kruti Dev 010: full letters, half letters and vowel signs as they are typed.
export const FULL = pairs(`कd गx चp छN जt झ> टV ठB डM ढ< तr दn नu पi फQ बc मe य; रj लy वo सl हg`);
/** Letters that are a half letter followed by the long stroke (k). */
export const HALF = pairs(`कD ख[ गX घ? चP जT ण. तR थF ध/ नU पI बC भH मE लY वO श' ष" सL`);
export const SIGN = pairs('ाk िf ीh ुq ूw ेs ैS ोks ौkS ंa');
export const VOWEL = pairs('अv आvk इb ईbZ उm ए, ऐ,s ओvks औvkS');
export const WHOLE: [string, string, string][] = [['क्ष', '{k', 'क्ष्'], ['त्र', '=', 'त्र'], ['ज्ञ', 'K', 'ज्ञ'], ['श्र', 'J', 'श्र']];
const SYLLABLE = /(?:[क-ह]्)*[क-ह][ा-ौ]?ं?|[अ-औ]ं?/g;

function krutiSyllable(s: string, part: number): Stroke[] | null {
  const out: Stroke[] = [], add = (key: string, glyph: string) => out.push({ key, glyph, part });
  const vowel = VOWEL[s[0]];
  if (vowel) { [...vowel].forEach((k, i) => add(k, i ? (k === 'k' ? 'ा' : k === 's' ? 'े' : k === 'S' ? 'ै' : 'र्') : s[0] === 'आ' || s[0] === 'ओ' || s[0] === 'औ' ? 'अ' : s[0] === 'ई' ? 'इ' : s[0] === 'ऐ' ? 'ए' : s[0])); if (s[1] === 'ं') add('a', 'ं'); return out; }
  const m = s.match(/^((?:[क-ह]्)*[क-ह])([ा-ौ]?)(ं?)$/); if (!m) return null;
  let body = m[1];
  if (m[2] === 'ि') add('f', 'ि'); // Kruti Dev types the short i before its letter.
  while (body) {
    const whole = WHOLE.find(w => body.startsWith(w[0]));
    if (whole) { [...whole[1]].forEach((k, i) => add(k, i ? 'ा' : whole[2])); body = body.slice(whole[0].length); if (body) return null; break; }
    const c = body[0], half = body[1] === '्';
    if (half && body.slice(2) === 'र' && FULL[c]) { add(FULL[c], c); add('z', '्र'); break; }
    if (half) { if (!HALF[c]) return null; add(HALF[c], c + '्'); body = body.slice(2); continue; }
    if (FULL[c]) add(FULL[c], c); else if (HALF[c]) { add(HALF[c], c + '्'); add('k', 'ा'); } else return null;
    body = '';
  }
  if (m[2] && m[2] !== 'ि') [...SIGN[m[2]]].forEach((k, i) => add(k, SIGN[m[2]].length > 1 && !i ? 'ा' : k === 's' ? 'े' : k === 'S' ? 'ै' : m[2]));
  if (m[3]) add('a', 'ं');
  return out;
}

/** The key presses that type a word, or null if this layout cannot type it. */
export function typing(word: string, lang: Lang, layout: Layout): Typed | null {
  const parts = lang === 'hi' ? word.match(SYLLABLE) ?? [] : [...word];
  if (parts.join('') !== word) return null;
  const strokes: Stroke[] = [];
  for (let part = 0; part < parts.length; part++) {
    if (layout === 'kruti') { const s = krutiSyllable(parts[part], part); if (!s) return null; strokes.push(...s); continue; }
    for (const glyph of parts[part]) {
      const key = layout === 'inscript' ? INSCRIPT[glyph] : layout === 'phonetic' ? PHONETIC[glyph] : glyph;
      if (!key) return null;
      strokes.push({ key, glyph, part });
    }
  }
  return { parts: [...parts], strokes };
}
/** A keyboard already set to Hindi or Urdu sends the letter itself, and that counts too. */
export const hits = (s: Stroke, key: string, layout: Layout) => key === s.key || (layout !== 'kruti' && key === s.glyph) || (layout === 'qwerty' && key.toLowerCase() === s.key);

export const LAYOUTS: Record<Lang, [Layout, string][]> = { en: [['qwerty', 'QWERTY']], hi: [['kruti', 'Kruti Dev'], ['inscript', 'InScript']], ur: [['phonetic', 'Phonetic']] };
/** The game's own keys on phones. */
export const PAD: Record<Lang, string[]> = {
  en: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
  hi: ['कखगघचछजझट', 'ठडढणतथदधन', 'पफबभमयरलव', 'शषसहअआइईउ', 'ािीुूेैोौ', '्ंएऐओऔञ'],
  ur: ['ابپتٹثجچح', 'خدڈذرڑزژس', 'شصضطظعغفق', 'کگلمنںوہھ', 'ءئیےآ'],
};
