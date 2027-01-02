import { FULL, HALF, INSCRIPT, PHONETIC, SIGN, VOWEL, WHOLE } from '../express/keys';

export const ROWS = ['`1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", 'zxcvbnm,./'];
export const SHIFTED = ['~!@#$%^&*()_+', 'QWERTYUIOP{}|', 'ASDFGHJKL:"', 'ZXCVBNM<>?'];

/** Turns "letter -> key" maps into "key -> letter". Only letters typed with one key are kept. */
function byKey(...maps: Record<string, string>[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const map of maps) for (const [glyph, key] of Object.entries(map)) if (key.length === 1) out[key] = glyph;
  return out;
}
const half = Object.fromEntries(Object.entries(HALF).map(([letter, key]) => [letter + '्', key]));
const whole = Object.fromEntries(WHOLE.map(([, keys, glyph]) => [glyph, keys[0]]));
// Keys the game does not ask for, checked against a Kruti Dev to Unicode converter.
const MORE = { 'र्': 'Z', '्र': 'z', 'रु': '#', 'रू': ':', 'द्ध': ')', 'द्व': '}', 'द्य': '|', 'ऋ': '_', 'ळ': 'G', 'ः': '%', 'ॅ': 'W', '्': '~', '़': '+', '।': 'A', '‘': '^', '’': '*', '.': '-', '-': '&', '/': '@', ',': ']', '?': '\\', ';': '(' };
export const KRUTI_KEYS = byKey(MORE, whole, half, SIGN, VOWEL, FULL);
export const INSCRIPT_KEYS = byKey(INSCRIPT);
export const URDU_KEYS = byKey(PHONETIC);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** A sign needs something to sit on: a dotted circle. */
export const sign = (g: string) => /^[\u093c-\u094d\u0902]/.test(g) ? '\u25cc' + g : g;
const show = (g: string) => esc(sign(g));

/** The picture of a keyboard: the letter with Shift above, without Shift below, the English key in the corner. */
export function keyboard(keys: Record<string, string>, lang: string, label: string): string {
  return `<div class="kb-wrap" tabindex="0" role="group" aria-label="${esc(label)}"><div class="kb" lang="${lang}">${ROWS.map((row, r) => `<div class="kb-row r${r}">${[...row].map((key, i) => {
    const up = SHIFTED[r][i], a = keys[key], b = keys[up];
    return `<div class="key" data-k="${esc(key)}"><small lang="en">${esc(key.toUpperCase())}</small>${b ? `<span class="up">${show(b)}</span>` : ''}${a ? `<span class="low">${show(a)}</span>` : ''}</div>`;
  }).join('')}</div>`).join('')}</div></div>`;
}
const FINGERS: [string, string][] = [['`1qaz', 'left little finger'], ['2wsx', 'left ring finger'], ['3edc', 'left middle finger'], ['45rtfgvb', 'left index finger'], ['67yuhjnm', 'right index finger'], ['8ik,', 'right middle finger'], ['9ol.', 'right ring finger'], ["0-=p[]\\;'/", 'right little finger']];
/** The key on the keyboard, whether Shift is held, and the finger that presses it. */
export function press(k: string) {
  const row = SHIFTED.findIndex(r => r.includes(k)), key = row < 0 ? k : ROWS[row][SHIFTED[row].indexOf(k)];
  return { key, shift: row >= 0, finger: FINGERS.find(f => f[0].includes(key))?.[1] ?? '' };
}
const keyName = (keys: string) => [...keys].map(k => {
  const row = SHIFTED.findIndex(r => r.includes(k));
  return row < 0 ? `<kbd>${esc(k.toUpperCase())}</kbd>` : `<kbd>Shift</kbd>+<kbd>${esc(ROWS[row][SHIFTED[row].indexOf(k)].toUpperCase())}</kbd>`;
}).join(' ');

/** A plain table of every letter and the keys that type it. */
export const krutiTable = () => {
  const all: [string, string][] = [
    ...Object.entries(VOWEL), ...'कखगघचछजझटठडढणतथदधनपफबभमयरलवशषसह'.split('').map(l => [l, FULL[l] ?? HALF[l] + 'k'] as [string, string]),
    ...WHOLE.map(([l, k]) => [l, k] as [string, string]),
  ];
  return `<ul class="letters" lang="hi">${all.map(([l, k]) => `<li><b>${l}</b><span lang="en">${keyName(k)}</span></li>`).join('')}</ul>`;
};
export const halfTable = () => `<ul class="letters" lang="hi">${Object.entries(HALF).map(([l, k]) => `<li><b>${l}्</b><span lang="en">${keyName(k)}</span></li>`).join('')}</ul>`;
export const urduTable = () => `<ul class="letters" lang="ur">${Object.entries(PHONETIC).map(([l, k]) => `<li><b>${l}</b><span lang="en">${keyName(k)}</span></li>`).join('')}</ul>`;
