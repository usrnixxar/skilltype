import { press, ROWS, SHIFTED, sign } from './keyboard';

/**
 * The keyboard of the lessons with two hands on it. The finger that has to press the next key turns blue and
 * moves there. Everything is drawn here as SVG, in a space where one key is 54 units wide.
 */
const U = 54, K = 49, WIDE = 15 * U, HIGH = 5 * U + 42, MIRROR = 729;
interface Key { id: string; x: number; y: number; w: number; label?: string }
type Point = [number, number];
const KEYS: Key[] = (() => {
  const out: Key[] = [], left = [0, 1.5, 1.75, 2.25];
  const add = (row: number, from: number, units: number, id: string, label?: string) => out.push({ id, x: from * U, y: row * U, w: units * U - (U - K), label });
  ROWS.forEach((row, r) => [...row].forEach((k, i) => add(r, left[r] + i, k === '\\' ? 1.5 : 1, k)));
  add(0, 13, 2, 'back', 'Backspace'); add(1, 0, 1.5, 'tab', 'Tab'); add(2, 0, 1.75, 'caps', 'Caps'); add(2, 12.75, 2.25, 'enter', 'Enter');
  add(3, 0, 2.25, 'shiftL', 'Shift'); add(3, 12.25, 2.75, 'shiftR', 'Shift');
  ['Ctrl', 'Win', 'Alt'].forEach((n, i) => add(4, i * 1.25, 1.25, `l${n}`, n)); add(4, 3.75, 6.25, ' ', 'Space'); ['Alt', 'Win', 'Menu', 'Ctrl'].forEach((n, i) => add(4, 10 + i * 1.25, 1.25, `r${n}`, n));
  return out;
})();
const at = (id: string): Point => { const k = KEYS.find(x => x.id === id)!; return [k.x + k.w / 2, k.y + K / 2]; };

// The left hand at rest: where each finger starts, where its tip lies and how thick it is. The right hand is its mirror.
const FINGERS: { base: Point; tip: Point; from: number; to: number }[] = [
  { base: [124, 262], tip: [120, 146], from: 31, to: 24 }, { base: [163, 250], tip: [175, 138], from: 35, to: 27 }, { base: [205, 246], tip: [229, 135], from: 36, to: 28 },
  { base: [246, 254], tip: [283, 140], from: 36, to: 28 }, { base: [256, 300], tip: [322, 240], from: 40, to: 31 },
];
const NAMES = ['little', 'ring', 'middle', 'index'];
const n = (v: number) => v.toFixed(1);

/** The outline of a finger: a bent line that gets thinner towards a round tip. */
function finger(base: Point, tip: Point, from: number, to: number, bend: number): string {
  const dx = tip[0] - base[0], dy = tip[1] - base[1], mid: Point = [(base[0] + tip[0]) / 2 + dy * bend, (base[1] + tip[1]) / 2 - dx * bend], a: string[] = [], b: string[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, s = 1 - t, x = s * s * base[0] + 2 * s * t * mid[0] + t * t * tip[0], y = s * s * base[1] + 2 * s * t * mid[1] + t * t * tip[1];
    const vx = 2 * s * (mid[0] - base[0]) + 2 * t * (tip[0] - mid[0]), vy = 2 * s * (mid[1] - base[1]) + 2 * t * (tip[1] - mid[1]), l = Math.hypot(vx, vy) || 1;
    // A little wider at the joint in the middle of the finger.
    const r = (from + (to - from) * t + Math.sin(t * Math.PI * 2 - 0.9) * 1.1) / 2;
    a.push(`${n(x - (vy / l) * r)} ${n(y + (vx / l) * r)}`); b.unshift(`${n(x + (vy / l) * r)} ${n(y - (vx / l) * r)}`);
  }
  return `M${a.join('L')}A${n(to / 2)} ${n(to / 2)} 0 0 0 ${b.join('L')}Z`;
}
const PALM = 'M107 246C112 228 138 216 162 213C196 205 244 210 263 232C271 244 274 260 281 274C289 292 274 322 262 352L116 352C114 318 102 282 107 246Z';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function labels(glyphs: Record<string, string>, lang: string): string {
  return KEYS.map(k => {
    const t = (x: number, y: number, c: string, s: string, l = '') => `<text x="${n(k.x + x)}" y="${n(k.y + y)}" class="${c}"${l ? ` lang="${l}"` : ''}>${esc(s)}</text>`;
    if (k.label) return `<g data-l="${k.id}">${k.id === ' ' ? t(k.w / 2, 30, 'w c', k.label) : t(8, K - 9, 'w', k.label)}</g>`;
    const r = ROWS.findIndex(x => x.includes(k.id)), up = SHIFTED[r][ROWS[r].indexOf(k.id)], letter = /[a-z]/.test(k.id);
    const body = lang === 'en' ? letter ? t(K / 2, 31, 'big c', k.id.toUpperCase()) : t(K / 2, 20, 'up c', up) + t(K / 2, 40, 'low c', k.id)
      : t(7, K - 7, 'w', k.id.toUpperCase()) + (glyphs[up] ? t(6, 20, 'up', sign(glyphs[up]), lang) : '') + (glyphs[k.id] ? t(K - 7, K - 13, 'low e', sign(glyphs[k.id]), lang) : '');
    return `<g data-l="${esc(k.id)}">${body}</g>`;
  }).join('');
}

export function createBoard(box: HTMLElement, glyphs: Record<string, string>, lang: string, name: string) {
  const fingers = (kind: string) => FINGERS.map((_, i) => `<path class="${kind}" data-f="${i}"/>`).join(''), palm = (kind: string) => `<path class="${kind}" data-f="palm"/>`;
  const nails = FINGERS.map((_, i) => `<ellipse class="nail" data-n="${i}" rx="6.5" ry="8.5"/>`).join('');
  box.innerHTML = `<div class="board" tabindex="0" role="group" aria-label="${esc(name)}"><svg viewBox="-6 -6 ${WIDE + 7} ${HIGH}" role="img" aria-label="Keyboard with two hands">
<defs><linearGradient id="skin" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="330"><stop offset="0" stop-color="#f0c09b"/><stop offset=".55" stop-color="#d99f77"/><stop offset="1" stop-color="#b97b55"/></linearGradient>${['L', 'R'].map(h => `<linearGradient id="hot${h}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#37c6ff"/><stop offset=".62" stop-color="#37c6ff"/><stop offset="1" stop-color="#37c6ff" stop-opacity="0"/></linearGradient>`).join('')}</defs>
<g class="keys">${KEYS.map(k => `<rect data-k="${esc(k.id)}" x="${k.x}" y="${k.y}" width="${n(k.w)}" height="${K}" rx="8"/>`).join('')}<path class="bump" d="M275 155h17M437 155h17"/></g>
<g class="hands">${['L', 'R'].map(h => `<g class="hand" data-h="${h}"${h === 'R' ? ` transform="translate(${MIRROR} 0) scale(-1 1)"` : ''}><g class="skin">${palm('edge')}${fingers('edge')}${palm('f')}${fingers('f')}<path class="line" data-f="line"/>${nails}</g>${fingers('hot')}</g>`).join('')}</g>
<g class="labels">${labels(glyphs, lang)}</g></svg></div>`;
  const svg = box.querySelector('svg')!, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hands = (['L', 'R'] as const).map(h => {
    const g = svg.querySelector<SVGGElement>(`[data-h="${h}"]`)!;
    return { h, paths: FINGERS.map((_, i) => [...g.querySelectorAll<SVGPathElement>(`[data-f="${i}"]`)]), nails: FINGERS.map((_, i) => g.querySelector<SVGElement>(`[data-n="${i}"]`)!), palms: [...g.querySelectorAll('[data-f="palm"]')], line: g.querySelector('[data-f="line"]')!, grad: svg.querySelector(`#hot${h}`)!,
      now: FINGERS.map(f => [...f.tip] as Point), move: [0, 0] as Point, goal: FINGERS.map(f => [...f.tip] as Point), push: [0, 0] as Point, hot: -1 };
  });
  function draw() {
    for (const o of hands) {
      const [mx, my] = o.move;
      for (const p of o.palms) { p.setAttribute('d', PALM); p.setAttribute('transform', `translate(${n(mx)} ${n(my)})`); }
      o.line.setAttribute('d', 'M140 232q4 9 3 19M183 224q3 9 2 19M228 228q2 8 0 17'); o.line.setAttribute('transform', `translate(${n(mx)} ${n(my)})`);
      FINGERS.forEach((f, i) => {
        const base: Point = [f.base[0] + mx, f.base[1] + my], tip = o.now[i], d = finger(base, tip, f.from, f.to, i === 4 ? 0.12 : i === 3 ? -0.07 : i === 0 ? 0.05 : -0.02);
        o.paths[i].forEach(p => p.setAttribute('d', d));
        const a = Math.atan2(tip[0] - base[0], base[1] - tip[1]) * 57.3;
        o.nails[i].setAttribute('transform', `translate(${n(tip[0])} ${n(tip[1])}) rotate(${n(a)}) translate(0 -3)`);
        if (i === o.hot) { o.grad.setAttribute('x1', n(tip[0])); o.grad.setAttribute('y1', n(tip[1])); o.grad.setAttribute('x2', n(base[0])); o.grad.setAttribute('y2', n(base[1])); }
      });
    }
  }
  let frame = 0;
  function run() {
    cancelAnimationFrame(frame); let last = performance.now();
    const step = (t: number) => {
      const k = calm ? 1 : 1 - Math.exp(-(t - last) / 38); last = t; let far = 0;
      for (const o of hands) for (const [now, goal] of [...o.now.map((p, i) => [p, o.goal[i]] as const), [o.move, o.push] as const]) for (const c of [0, 1] as const) { now[c] += (goal[c] - now[c]) * k; far = Math.max(far, Math.abs(goal[c] - now[c])); }
      draw(); if (far > 0.3) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }
  /** Sends a finger of one hand to a key. */
  function send(h: 'L' | 'R', f: number, id: string) {
    const o = hands[h === 'L' ? 0 : 1], [x, y] = f === 4 ? [h === 'L' ? 322 : MIRROR - 322, 244] : at(id), to: Point = [h === 'L' ? x : MIRROR - x, y + 7], home = FINGERS[f].tip, dx = to[0] - home[0], dy = to[1] - home[1];
    // A far key takes the whole hand along, as it does in life.
    const pull = Math.hypot(dx, dy) > 40 && f !== 4 ? 0.5 : 0;
    o.hot = f; o.push = [dx * pull, dy * pull]; o.goal = FINGERS.map((g, i) => i === f ? to : [g.tip[0] + o.push[0] * 0.8, g.tip[1] + o.push[1] * 0.8]);
  }
  draw();
  return {
    /** The next key to press: a character, a space, or nothing. */
    show(key: string) {
      svg.querySelectorAll('.on').forEach(e => e.classList.remove('on'));
      for (const o of hands) { o.hot = -1; o.push = [0, 0]; o.goal = FINGERS.map(f => [...f.tip] as Point); }
      const light = (id: string) => [...svg.querySelectorAll<SVGElement>('[data-k],[data-l]')].filter(e => e.dataset.k === id || e.dataset.l === id).forEach(e => e.classList.add('on'));
      if (key === ' ') { light(' '); send('R', 4, ' '); }
      else if (key) {
        const p = press(key), h = p.finger.startsWith('left') ? 'L' as const : 'R' as const;
        light(p.key); send(h, NAMES.findIndex(x => p.finger.includes(x)), p.key);
        if (p.shift) { const other = h === 'L' ? 'R' : 'L'; light(`shift${other}`); send(other, 0, `shift${other}`); }
      }
      hands.forEach(o => o.paths.forEach((ps, i) => ps.forEach(p => { if (p.classList.contains('hot')) { p.classList.toggle('on', i === o.hot); p.setAttribute('fill', `url(#hot${o.h})`); } })));
      run();
    },
    hands(on: boolean) { svg.classList.toggle('no-hands', !on); },
  };
}
