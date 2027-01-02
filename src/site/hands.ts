import { press, ROWS, SHIFTED, sign } from './keyboard';

/**
 * The keyboard of the lessons with two hands on it, drawn as a white line that fades at the wrist. The finger that
 * has to press the next key turns blue, moves there and taps. Everything is drawn here as SVG, in a space where one key is 54 units wide.
 */
const U = 54, K = 49, WIDE = 15 * U, HIGH = 5 * U + 50, MIRROR = 729;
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
const FINGERS: { base: Point; tip: Point; from: number; to: number; bend: number }[] = [
  { base: [128, 268], tip: [121, 155], from: 33, to: 22, bend: -0.06 }, { base: [165, 262], tip: [175, 147], from: 36, to: 24, bend: -0.05 }, { base: [203, 260], tip: [229, 146], from: 37, to: 25, bend: -0.05 },
  { base: [238, 268], tip: [283, 149], from: 37, to: 25, bend: -0.08 }, { base: [192, 304], tip: [322, 242], from: 50, to: 26, bend: 0.1 },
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
const PALM = 'M111 262C122 236 148 228 166 228C190 222 226 224 242 242C254 254 252 268 248 280C246 300 236 318 214 330C192 342 174 354 158 374L50 374C78 342 100 320 107 296C110 284 110 272 111 262Z';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function labels(glyphs: Record<string, string>, lang: string): string {
  return KEYS.map(k => {
    const t = (x: number, y: number, c: string, s: string, l = '') => `<text x="${n(k.x + x)}" y="${n(k.y + y)}" class="${c}"${l ? ` lang="${l}"` : ''}>${esc(s)}</text>`;
    if (k.label) return `<g data-l="${k.id}">${k.id === ' ' ? t(k.w / 2, 30, 'w c', k.label) : t(8, K - 9, 'w', k.label)}</g>`;
    const r = ROWS.findIndex(x => x.includes(k.id)), up = SHIFTED[r][ROWS[r].indexOf(k.id)], letter = /[a-z]/.test(k.id);
    const body = lang === 'en' ? letter ? t(K / 2, 23, 'big c', k.id.toUpperCase()) : t(K / 2 - 9, 21, 'up c', up) + t(K / 2 + 9, 21, 'low c', k.id)
      : t(7, K - 7, 'w', k.id.toUpperCase()) + (glyphs[up] ? t(6, 20, 'up', sign(glyphs[up]), lang) : '') + (glyphs[k.id] ? t(K - 6, 24, 'low e', sign(glyphs[k.id]), lang) : '');
    return `<g data-l="${esc(k.id)}">${body}</g>`;
  }).join('');
}

export function createBoard(box: HTMLElement, glyphs: Record<string, string>, lang: string, name: string) {
  const shape = (kind: string) => `<path class="${kind}" data-f="palm"/>${FINGERS.map((_, i) => `<path class="${kind}" data-f="${i}"/>`).join('')}`;
  box.innerHTML = `<div class="board" tabindex="0" role="group" aria-label="${esc(name)}"><svg viewBox="-6 -6 ${WIDE + 7} ${HIGH}" role="img" aria-label="Keyboard with two hands">
<defs><linearGradient id="wrist" x1="0" y1="0" x2="0" y2="1"><stop offset=".78" stop-color="#fff"/><stop offset=".97" stop-color="#000"/></linearGradient>${['L', 'R'].map(h => `<linearGradient id="hot${h}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4dd0ff"/><stop offset=".5" stop-color="#4dd0ff"/><stop offset=".85" stop-color="#4dd0ff" stop-opacity="0"/></linearGradient>`).join('')}</defs>
<g class="keys">${KEYS.map(k => `<rect data-k="${esc(k.id)}" x="${k.x}" y="${k.y}" width="${n(k.w)}" height="${K}" rx="8"/>`).join('')}<path class="bump" d="M275 155h17M437 155h17"/></g>
<g class="hands">${['L', 'R'].map(h => `<g class="hand" data-h="${h}"${h === 'R' ? ` transform="translate(${MIRROR} 0) scale(-1 1)"` : ''}><mask id="cut${h}" maskUnits="userSpaceOnUse" x="-200" y="-60" width="900" height="440"><rect x="-200" y="-60" width="900" height="400" fill="url(#wrist)"/>${shape('cut')}</mask><g mask="url(#cut${h})">${shape('edge')}</g><circle class="ring" r="0"/>${FINGERS.map((_, i) => `<path class="hot" data-f="${i}"/>`).join('')}</g>`).join('')}</g>
<g class="labels">${labels(glyphs, lang)}</g></svg></div>`;
  const svg = box.querySelector('svg')!, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hands = (['L', 'R'] as const).map(h => {
    const g = svg.querySelector<SVGGElement>(`[data-h="${h}"]`)!;
    return { h, paths: FINGERS.map((_, i) => [...g.querySelectorAll<SVGPathElement>(`[data-f="${i}"]`)]), palms: [...g.querySelectorAll('[data-f="palm"]')], ring: g.querySelector('.ring')!, grad: svg.querySelector(`#hot${h}`)!,
      now: FINGERS.map(f => [...f.tip] as Point), move: [0, 0] as Point, goal: FINGERS.map(f => [...f.tip] as Point), push: [0, 0] as Point, hot: -1 };
  });
  /** One frame. The active finger comes down on its key, rests and lifts again every 1.3 seconds. */
  function draw(time = 0) {
    const t = calm ? 0.5 : (time % 1300) / 1300, lift = calm ? 0 : Math.max(0, Math.cos(t * Math.PI * 2)) ** 1.5;
    hands.forEach((o, k) => {
      // The hands are never quite still.
      const sway = calm ? 0 : Math.sin(time / 900 + k * 1.7) * 1.3, mx = o.move[0], my = o.move[1] + sway;
      for (const p of o.palms) { p.setAttribute('d', PALM); p.setAttribute('transform', `translate(${n(mx)} ${n(my)})`); }
      FINGERS.forEach((f, i) => {
        const base: Point = [f.base[0] + mx, f.base[1] + my], [x, y] = o.now[i], hot = i === o.hot, up = hot ? lift * 11 : 0, l = Math.hypot(base[0] - x, base[1] - y) || 1;
        const tip: Point = [x + ((base[0] - x) / l) * up, y + ((base[1] - y) / l) * up + (hot ? 0 : sway * 0.6)], d = finger(base, tip, f.from, f.to + up * 0.25, f.bend);
        o.paths[i].forEach(p => p.setAttribute('d', d));
        if (!hot) return;
        o.grad.setAttribute('x1', n(tip[0])); o.grad.setAttribute('y1', n(tip[1])); o.grad.setAttribute('x2', n(base[0])); o.grad.setAttribute('y2', n(base[1]));
        // A ring spreads from the key each time the finger lands.
        const wave = Math.min(1, Math.max(0, (t - 0.25) / 0.5)); o.ring.setAttribute('cx', n(x)); o.ring.setAttribute('cy', n(y)); o.ring.setAttribute('r', n(10 + wave * 24)); o.ring.setAttribute('opacity', calm ? '0' : n(t < 0.25 || t > 0.75 ? 0 : 1 - wave));
      });
      if (o.hot < 0) o.ring.setAttribute('opacity', '0');
    });
  }
  let frame = 0;
  function run() {
    cancelAnimationFrame(frame); let last = performance.now();
    const step = (t: number) => {
      const k = calm ? 1 : 1 - Math.exp(-(t - last) / 38); last = t; let far = 0;
      for (const o of hands) for (const [now, goal] of [...o.now.map((p, i) => [p, o.goal[i]] as const), [o.move, o.push] as const]) for (const c of [0, 1] as const) { now[c] += (goal[c] - now[c]) * k; far = Math.max(far, Math.abs(goal[c] - now[c])); }
      draw(t); if (!box.isConnected || !svg.isConnected) return; if (far > 0.3 || (!calm && !svg.classList.contains('no-hands'))) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }
  /** Sends a finger of one hand to a key. */
  function send(h: 'L' | 'R', f: number, id: string) {
    const o = hands[h === 'L' ? 0 : 1], [x, y] = f === 4 ? [h === 'L' ? 322 : MIRROR - 322, 240] : at(id), to: Point = [h === 'L' ? x : MIRROR - x, y + 14], home = FINGERS[f].tip, dx = to[0] - home[0], dy = to[1] - home[1];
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
      hands.forEach(o => o.paths.forEach((ps, i) => ps.forEach(p => { if (p.classList.contains('hot')) { p.classList.toggle('on', i === o.hot); p.setAttribute('fill', `url(#hot${o.h})`); p.setAttribute('stroke', `url(#hot${o.h})`); } })));
      run();
    },
    hands(on: boolean) { svg.classList.toggle('no-hands', !on); run(); },
  };
}
