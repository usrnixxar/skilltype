// The two playable fighters, drawn in code. Each is split into layers that share one
// 360x460 frame so the canvas can bob the body and kick the gun arm on its own.
export type Look = 'male' | 'female';
export const FRAME = { w: 360, h: 460 };
export const SHOULDER = { x: 176, y: 186 };
export const MUZZLE = { x: 352, y: 180 };

export const FIGHTERS: Record<Look, { name: string; title: string; label: string }> = {
  male: { name: 'Veer', title: 'Night Patrol', label: 'Male' },
  female: { name: 'Tara', title: 'Ghost Hunter', label: 'Female' },
};

const INK = '#0b171c';
type P = [number, number, number]; // x, y, half width

/** A tapered limb through several joints, outlined, with a shaded lower edge. */
function limb(pts: P[], fill: string, shade: string, id: string, side = 1): string {
  const left: string[] = [], right: string[] = [];
  pts.forEach(([x, y, w], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * w, ny = (dx / len) * w;
    left.push(`${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`);
    right.unshift(`${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}`);
  });
  const smooth = (p: string[]) => {
    const q = p.map(s => s.split(' ').map(Number));
    let d = '';
    for (let i = 1; i < q.length; i++) {
      const p0 = q[Math.max(0, i - 2)], p1 = q[i - 1], p2 = q[i], p3 = q[Math.min(q.length - 1, i + 1)];
      const c = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c.map(n => n.toFixed(1)).join(' ')} ${p2[0]} ${p2[1]}`;
    }
    return d;
  };
  const d = `M${left[0]}${smooth(left)}L${right[0]}${smooth(right)}Z`;
  const off = side * pts[1][2] * 0.95;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` +
    `<g clip-path="url(#${id})"><path d="${d}" fill="${shade}" transform="translate(${-off} ${Math.abs(off) * 0.35})"/></g>`;
}
const line = (d: string, w = 4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d: string, fill: string, w = 5) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
const flat = (d: string, fill: string, o = 1) => `<path d="${d}" fill="${fill}" opacity="${o}"/>`;

interface Kit { skin: string; skinS: string; hair: string; hairS: string; coat: string; coatS: string; trim: string; shirt: string; leg: string; legS: string; boot: string; bootS: string; glow: string }
const KIT: Record<Look, Kit> = {
  male: { skin: '#d9935f', skinS: '#b26d42', hair: '#23222e', hairS: '#454660', coat: '#ff6b3d', coatS: '#c9432a', trim: '#ffe0a3', shirt: '#23363d', leg: '#33525b', legS: '#223a42', boot: '#e8d6b0', bootS: '#b79f74', glow: '#ffd45e' },
  female: { skin: '#e7a878', skinS: '#c07c52', hair: '#4a1f38', hairS: '#7c3556', coat: '#19b5a0', coatS: '#0e8074', trim: '#ffd45e', shirt: '#f6efe0', leg: '#2b3350', legS: '#1b2139', boot: '#ff8f6b', bootS: '#c95f45', glow: '#7dfbe0' },
};

function boot(x: number, y: number, k: Kit): string {
  return shape(`M${x - 17} ${y - 34}L${x + 17} ${y - 34}L${x + 18} ${y - 12}Q${x + 44} ${y - 12} ${x + 48} ${y + 4}L${x + 48} ${y + 12}L${x - 20} ${y + 12}Z`, k.boot, 6) +
    flat(`M${x - 14} ${y - 31}L${x - 3} ${y - 31}L${x} ${y + 3}L${x - 17} ${y + 3}Z`, k.bootS) +
    `<path d="M${x - 20} ${y + 5}H${x + 48}V${y + 12}H${x - 20}Z" fill="${INK}"/>` + line(`M${x - 13} ${y - 22}H${x + 14}`, 4);
}

function legs(look: Look): string {
  const k = KIT[look], f = look === 'female', w = f ? 0.86 : 1;
  return limb([[158, 268, 30 * w], [122, 340, 23 * w], [98, 412, 15 * w]], k.legS, k.legS, 'lb') + boot(94, 436, k) +
    limb([[188, 268, 31 * w], [228, 338, 25 * w], [220, 412, 16 * w]], k.leg, k.legS, 'lf') + boot(218, 436, k) +
    (f ? line('M214 322L242 330', 5, k.trim) : shape('M206 318L246 312L250 344L214 352Z', '#46707b') + line('M210 330L247 324', 3)) ;
}

function face(look: Look, k: Kit): string {
  const f = look === 'female';
  return shape('M150 84Q150 46 192 46Q236 46 237 88Q238 116 222 132Q208 144 194 143Q160 138 150 104Z', k.skin, 6) +
    flat('M153 88Q156 132 196 140Q170 118 170 84Z', k.skinS) +
    // eyes, looking right at the enemy
    `<path d="M187 92Q196 84 205 92L203 106Q195 110 188 105Z" fill="#fff"/><path d="M219 92Q227 85 233 93L231 106Q225 109 220 105Z" fill="#fff"/>` +
    `<ellipse cx="199" cy="99" rx="5.5" ry="7" fill="${INK}"/><ellipse cx="228" cy="99" rx="4.8" ry="7" fill="${INK}"/><circle cx="201" cy="96" r="2" fill="#fff"/><circle cx="230" cy="96" r="2" fill="#fff"/>` +
    (f ? line('M183 95Q194 82 206 91', 5) + line('M218 91Q227 83 236 93', 5) + line('M183 95L178 90', 4) : line('M184 90L206 91', 5) + line('M218 91L236 89', 5)) +
    line(f ? 'M186 80Q195 74 206 80' : 'M183 78L206 83', f ? 4 : 6) + line(f ? 'M219 80Q227 74 234 79' : 'M218 83L236 77', f ? 4 : 6) +
    line('M214 104L218 113L212 114', 3) + line(f ? 'M204 126Q213 131 221 124' : 'M203 127Q213 129 223 121', 4);
}

function body(look: Look): string {
  const k = KIT[look];
  if (look === 'male') {
    return shape('M146 60Q128 88 138 118L150 134L166 120L166 70Z', k.hair, 6) +
      shape('M172 128L210 132L208 172L168 172Z', k.skinS, 6) +
      // hood, jacket, shirt
      shape('M116 160Q128 134 166 140L212 148Q226 156 222 176L120 182Z', k.coatS, 6) +
      shape('M120 172Q150 156 184 162Q226 160 236 184L230 236Q228 262 222 284L130 284Q124 236 116 206Z', k.coat, 7) +
      flat('M123 178Q136 168 146 168Q140 220 156 281L133 281Q126 232 119 204Z', k.coatS) +
      shape('M186 160L216 164L218 281L192 281Q184 220 186 160Z', k.shirt, 5) +
      line('M187 162Q184 220 193 281', 7, k.trim) + line('M187 162Q184 220 193 281', 2) +
      shape('M128 270H226V290H128Z', INK, 4) + shape('M184 266H208V294H184Z', k.glow, 4) +
      shape('M136 262L162 262L164 300L138 300Z', '#5b4632', 5) + line('M139 276H162', 3) +
      face(look, k) +
      shape('M164 98Q152 92 150 106Q150 120 164 120Z', k.skin, 5) +
      // swept hair
      shape('M146 112Q126 62 158 38Q150 30 156 18Q176 24 184 30Q208 10 238 28Q232 32 232 38Q256 46 250 72Q240 66 232 68Q228 60 216 62Q222 72 218 78Q204 62 188 64Q172 72 172 96L162 96Q156 100 156 112Z', k.hair, 6) +
      flat('M160 46Q184 34 210 40Q186 44 166 62Z', k.hairS) +
      // goggles pushed up
      line('M150 72L240 62', 10) + line('M150 72L240 62', 4, '#7a6a4c') +
      shape('M184 54L212 50L216 70L188 74Z', '#7dfbe0', 5) + shape('M218 50L238 48L242 66L222 69Z', '#7dfbe0', 5) + line('M191 58L198 70', 3, '#fff');
  }
  return (
    // long ponytail behind
    shape('M150 44Q96 26 74 78Q58 126 78 172Q84 204 62 232Q98 230 112 196Q124 158 114 122Q116 92 150 84Z', k.hair, 6) +
    flat('M118 56Q86 78 88 128Q92 160 98 178Q104 150 98 122Q98 86 132 68Z', k.hairS) +
    shape('M174 128L206 132L206 172L170 172Z', k.skinS, 6) +
    // long coat tail
    shape('M132 240L110 350Q140 366 168 344L186 262Z', k.coatS, 6) +
    shape('M134 172Q156 160 184 164Q214 162 224 184L214 228L222 280L144 280L146 228Z', k.shirt, 6) +
    shape('M128 178Q148 160 178 162L188 226L182 284L172 338Q146 346 128 332Q138 278 140 232Q128 206 128 178Z', k.coat, 7) +
    flat('M132 182Q142 172 152 170Q150 210 156 236Q148 290 143 334Q136 333 131 329Q142 280 143 232Q132 206 132 182Z', k.coatS) +
    shape('M206 166Q222 166 230 186L220 226L226 276L208 284L204 226Z', k.coat, 5) +
    line('M178 164L188 226L182 282', 6, k.trim) + line('M178 164L188 226L182 282', 1.5) +
    shape('M146 262L224 262L226 280L144 280Z', INK, 4) + shape('M184 257H206V285H184Z', k.trim, 4) +
    face(look, k) +
    shape('M166 98Q155 94 154 106Q154 118 166 118Z', k.skin, 5) +
    // fringe
    shape('M148 104Q130 50 166 34Q204 16 236 42Q252 60 242 86Q236 66 216 60Q212 74 196 76Q200 68 198 62Q176 72 172 98L164 122Q152 116 148 104Z', k.hair, 6) +
    flat('M164 50Q190 32 218 44Q190 46 168 68Z', k.hairS) +
    shape('M134 44Q150 34 158 48Q160 62 146 68Q132 62 134 44Z', k.trim, 5) +
    // headset
    line('M164 96Q148 50 186 30', 7) + line('M164 96Q148 50 186 30', 3, '#f6efe0') +
    `<circle cx="162" cy="106" r="13" fill="${k.coat}" stroke="${INK}" stroke-width="5"/><circle cx="162" cy="106" r="5" fill="${k.trim}"/>` + line('M168 116Q182 134 200 134', 4) + `<circle cx="203" cy="134" r="4" fill="${INK}"/>`
  );
}

function gun(k: Kit): string {
  return shape('M196 168L304 162L304 196L268 202L262 232L240 232L238 204L196 204Z', '#e9eef0', 6) +
    flat('M199 188L301 182L301 193L266 199L260 229L252 229L252 200L199 201Z', '#a9b8be') +
    shape('M304 166H338V190H304Z', '#3c5058', 6) + shape('M338 160H352V196H338Z', k.coat, 5) +
    `<rect x="218" y="172" width="58" height="13" rx="6" fill="${INK}"/><rect x="222" y="175" width="50" height="7" rx="3.5" fill="${k.glow}"/>` +
    shape('M226 154L272 152L272 163L226 166Z', '#3c5058', 5) + shape('M196 172L176 176L178 206L196 202Z', '#3c5058', 5);
}

function arm(look: Look): string {
  const k = KIT[look], w = look === 'female' ? 0.84 : 1;
  const hand = (x: number, y: number) => shape(`M${x - 13} ${y - 8}Q${x} ${y - 18} ${x + 13} ${y - 8}L${x + 14} ${y + 8}Q${x + 2} ${y + 17} ${x - 12} ${y + 10}Z`, '#23363d', 5);
  return (
    // far arm reaches the barrel
    limb([[206, 190, 16 * w], [248, 222, 14 * w], [292, 208, 11 * w]], k.coatS, k.coatS, 'af') + hand(296, 202) +
    gun(k) +
    limb([[152, 186, 23 * w], [170, 238, 19 * w], [236, 220, 14 * w]], k.coat, k.coatS, 'an', 1) +
    line(look === 'male' ? 'M218 208L226 238' : 'M216 210L223 237', 8, k.trim) + hand(248, 216) +
    (look === 'male' ? shape('M134 176L158 170L164 192L140 198Z', k.trim, 4) + flat('M144 178L150 182L157 178L152 188L146 189Z', k.coatS) : shape('M136 178L160 172L162 184L138 191Z', k.trim, 4))
  );
}

const wrap = (inner: string, id: string, box = `0 0 ${FRAME.w} ${FRAME.h}`, w = FRAME.w, h = FRAME.h) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${w}" height="${h}">${inner.replace(/id="(\w+)"/g, `id="${id}$1"`).replace(/url\(#(\w+)\)/g, `url(#${id}$1)`)}</svg>`;

export const layerSvg = (look: Look, part: 'legs' | 'body' | 'arm') => wrap({ legs, body, arm }[part](look), look + part);
export const fighterSvg = (look: Look) => wrap(legs(look) + body(look) + arm(look), look + 'all');
export const portraitSvg = (look: Look) => wrap(body(look), look + 'face', '112 10 150 150', 150, 150);
export const svgUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
