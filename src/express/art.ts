import type { Lang } from './words';

// The whole scene is drawn here as SVG. Every layer repeats after WIDTH units, so it can scroll for ever.
const INK = '#14202b';
export const WIDTH = 2400, TRAIN = 1050, TRAIN_SCALE = 0.62;
interface Colours { sky: [string, string, string]; sun: string; far: string; mid: string; near: string; ground: string; dirt: string; town: string }
export const COLOURS: Record<Lang, Colours> = {
  en: { sky: ['#5fb4ea', '#bfe6f7', '#fdf1cf'], sun: '#fff3b8', far: '#7fb9a8', mid: '#4f9a78', near: '#2f7a5a', ground: '#e0b46c', dirt: '#b9803f', town: '#3f8f8a' },
  hi: { sky: ['#f28b3c', '#ffc26a', '#fff0c2'], sun: '#fff7d6', far: '#d98a4e', mid: '#b8633a', near: '#8c4630', ground: '#e7b25d', dirt: '#b06f35', town: '#a4523a' },
  ur: { sky: ['#17545c', '#3f9a8b', '#f3dd9c'], sun: '#fff0bd', far: '#2f7f78', mid: '#1f6562', near: '#154c4f', ground: '#c9a65c', dirt: '#8d6a38', town: '#1b5a5b' },
};
function random(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
const twice = (s: string) => `${s}<g transform="translate(${WIDTH} 0)">${s}</g>`;

/** Hills whose left and right edges meet. Drawn around y = 0, which is the rail. */
function hills(colour: string, base: number, height: number, count: number, seed: number) {
  const r = random(seed), w = WIDTH / count; let d = `M0 300V${base}`;
  for (let i = 0; i < count; i++) d += `Q${w * (i + 0.5)} ${base - height * (0.7 + r() * 0.9)} ${w * (i + 1)} ${base}`;
  return twice(`<path d="${d}V300Z" fill="${colour}"/>`);
}
export const far = (l: Lang) => hills(COLOURS[l].far, -110, 110, 7, 31);
export function town(l: Lang) {
  const c = COLOURS[l], r = random(77); let s = '', x = 20;
  while (x < WIDTH - 130) {
    const w = 54 + r() * 52, h = 60 + r() * 78, b = -36;
    s += `<path d="M${x} ${b}V${b - h}L${x + w / 2} ${b - h - 28}L${x + w} ${b - h}V${b}Z" fill="${c.town}"/>`;
    for (let i = 0; i < 2; i++) for (let j = 0; j < Math.floor(h / 44); j++) if (r() > 0.3) s += `<rect x="${x + w * 0.24 + i * w * 0.32}" y="${b - h + 16 + j * 30}" width="${w * 0.18}" height="15" rx="3" fill="#ffe59b" opacity=".8"/>`;
    x += w + 8;
    if (r() > 0.55) { const z = 24 + r() * 9; s += `<rect x="${x + z - 5}" y="-66" width="10" height="34" fill="${c.near}"/><circle cx="${x + z}" cy="-88" r="${z}" fill="${c.near}"/>`; x += z * 2; }
    x += 6 + r() * 70;
  }
  return hills(c.mid, -66, 70, 9, 83) + twice(s);
}
export function clouds() {
  const at = [[120, 90, 1], [720, 50, 0.7], [1300, 120, 1.05], [1900, 60, 0.85]];
  return twice(at.map(([x, y, s]) => `<g fill="#fff" opacity=".82" transform="translate(${x} ${y}) scale(${s})"><circle cx="40" cy="30" r="28"/><circle cx="80" cy="18" r="36"/><circle cx="122" cy="32" r="26"/><rect x="12" y="28" width="138" height="30" rx="15"/></g>`).join(''));
}
export const ties = () => Array.from({ length: 60 }, (_, i) => `<rect x="${i * 52}" y="-1" width="26" height="13" rx="3" fill="#6b4526"/>`).join('');

function wheel(x: number, y: number, r: number, colour = '#e8503a') {
  let spokes = ''; for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.3; spokes += `M${x} ${y}L${x + r * 0.72 * Math.cos(a)} ${y + r * 0.72 * Math.sin(a)}`; }
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${colour}" stroke="${INK}" stroke-width="6"/><path class="spokes" style="transform-origin:${x}px ${y}px" d="${spokes}" stroke="${INK}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="${r * 0.26}" fill="#ffe08a" stroke="${INK}" stroke-width="4"/>`;
}
function coach(i: number, fill: string, dark: string, letter: string, mirrored: boolean) {
  const urdu = letter === 'ب';
  return `<g transform="translate(${i * 240} 0)"><g class="coach" style="animation-delay:${i * 0.13}s"><rect y="-178" width="214" height="146" rx="16" fill="${fill}" stroke="${INK}" stroke-width="7"/><path d="M4-70H210V-44a10 10 0 0 1-10 10H14A10 10 0 0 1 4-44Z" fill="${dark}"/><path d="M-8-178Q107-214 222-178Z" fill="${dark}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><rect x="40" y="-164" width="134" height="106" rx="14" fill="#fff8e6" stroke="${INK}" stroke-width="6"/>
  <g${mirrored ? ' transform="translate(214 0) scale(-1 1)"' : ''}><text x="107" y="${urdu ? -92 : -76}" text-anchor="middle" font-weight="${urdu ? 700 : 800}" font-size="${urdu ? 66 : 104}" fill="${dark}" style="font-family:${urdu ? "'Noto Nastaliq Urdu'" : "'Baloo 2'"}">${letter}</text></g></g><path d="M-26-34H4M210-34H240" stroke="${INK}" stroke-width="9"/>${wheel(48, -22, 24)}${wheel(166, -22, 24)}</g>`;
}
/** Three coaches, one for each language, and the engine. Faces right; `mirrored` keeps the letters readable when the scene is flipped. */
export function train(mirrored: boolean) {
  return coach(0, '#2f6fe0', '#1d4fb0', 'A', mirrored) + coach(1, '#f0842a', '#c25f12', 'अ', mirrored) + coach(2, '#1f9d61', '#13744a', 'ب', mirrored) + `<path d="M694-34H726" stroke="${INK}" stroke-width="9"/><g transform="translate(720 0)">
  <path d="M0-40H296L330-8H300L280-26H0Z" fill="#e8503a" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><g class="coach" style="animation-delay:.4s"><rect x="92" y="-146" width="176" height="104" rx="18" fill="#263a4c" stroke="${INK}" stroke-width="7"/><path d="M96-122H264" stroke="#48647c" stroke-width="12" stroke-linecap="round"/><path d="M142-146V-42M210-146V-42" stroke="#ffc83d" stroke-width="8"/>
  <path d="M206-146V-192L194-218H250L238-192V-146Z" fill="#263a4c" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><rect x="190" y="-226" width="64" height="16" rx="6" fill="#ffc83d" stroke="${INK}" stroke-width="6"/><path d="M132-146a22 22 0 0 1 44 0Z" fill="#ffc83d" stroke="${INK}" stroke-width="6"/>
  <rect x="4" y="-206" width="98" height="166" rx="10" fill="#e8503a" stroke="${INK}" stroke-width="7"/><path d="M-12-206H116L104-228H0Z" fill="#b8341f" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><rect x="24" y="-182" width="56" height="54" rx="8" fill="#bfeaf7" stroke="${INK}" stroke-width="6"/><path d="M32-136 60-176" stroke="#fff" stroke-width="7" stroke-linecap="round"/><g class="cannon"><rect x="262" y="-80" width="74" height="24" rx="7" fill="#48647c" stroke="${INK}" stroke-width="6"/><rect x="326" y="-85" width="16" height="34" rx="5" fill="#ffc83d" stroke="${INK}" stroke-width="6"/></g><circle cx="276" cy="-104" r="20" fill="#fff3b8" stroke="${INK}" stroke-width="6"/></g>${wheel(54, -30, 34, '#ffc83d')}${wheel(140, -22, 24)}${wheel(210, -22, 24)}</g>`;
}
/** The mouth of the cannon, in train units. */
export const CANNON = { x: 1066, y: -68 };
export const CHIMNEY = { x: 942, y: -240 };
/** A boulder made of ten pieces that fit together. It stands on y = 0, and the train comes from the left. */
const PIECES = ['-88,0 -94,-40 -40,-40 -46,0', '-94,-40 -70,-88 -40,-40', '-70,-88 -30,-128 -8,-84 -40,-40', '-30,-128 24,-134 -8,-84', '24,-134 66,-104 34,-60 -8,-84', '66,-104 90,-56 34,-60', '90,-56 84,0 40,0 34,-60', '-40,-40 -8,-84 34,-60 0,-22', '-40,-40 0,-22 0,0 -46,0', '0,-22 34,-60 40,0 0,0'];
const STONE = ['#7f8894', '#a9b2bd', '#b7c0ca', '#c6ced6', '#a3acb7', '#8a939f', '#6f7884', '#98a1ad', '#8b94a0', '#78818d'];
/** The pieces break off in this order, the side that faces the train first. */
export const BREAKS = [1, 2, 3, 0, 4, 8, 7, 5, 9, 6];
export const SPLINTERS = 12, DUST = 6;
export function rock() {
  const middle = (t: string) => { const p = t.split(' ').map(q => q.split(',').map(Number)); return [0, 1].map(k => p.reduce((a, b) => a + b[k], 0) / p.length); };
  return `<ellipse class="shade" cx="0" cy="3" rx="104" ry="9" fill="${INK}" opacity=".28"/><path class="whole" d="M-88 0L-94-40L-70-88L-30-128L24-134L66-104L90-56L84 0Z" fill="${INK}" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>`
    + PIECES.map((t, i) => { const [x, y] = middle(t); return `<g class="piece"><polygon points="${t}" fill="${STONE[i]}" stroke="${STONE[i]}" stroke-width="2" stroke-linejoin="round" style="transform-origin:${x}px ${y}px"/></g>`; }).join('')
    + Array.from({ length: SPLINTERS }, (_, i) => `<g class="splinter"><path d="M-${8 + (i % 4) * 2} 4L-3-${8 + (i % 3) * 3}L${9 + (i % 3) * 2}-3L5 ${7 + (i % 2) * 3}Z" fill="${STONE[i % 10]}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>`).join('')
    + Array.from({ length: DUST }, () => '<circle class="dust" fill="#efe3c8"/>').join('');
}
