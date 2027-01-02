import { FRAME, MUZZLE, SHOULDER, layerSvg, svgUrl, type Look } from './fighter';

// Draws the whole fight on one canvas: sky, town, fighters, ghosts, bullets and effects.
const INK = '#0b171c';
export type Mood = 'night' | 'dusk';
const SKY: Record<Mood, string[]> = { night: ['#071f2a', '#0f4450', '#2f7d74', '#e9a765'], dusk: ['#2a1330', '#7a2a45', '#e2604a', '#ffc668'] };
const HILL: Record<Mood, string[]> = { night: ['#1c5c5f', '#12444b', '#0b3039'], dusk: ['#a63f49', '#6f2a41', '#451c34'] };
const GROUND: Record<Mood, [string, string]> = { night: ['#123a40', '#0a242b'], dusk: ['#5b2539', '#331425'] };
const GHOSTS = [['#d8fff3', '#8fdcc9', '#2bd9b4'], ['#ffe3c2', '#efb27c', '#ff9b3d'], ['#ffd3dc', '#e795a8', '#ff5d7d']];
const GLOW: Record<Look, string> = { male: '#ffd45e', female: '#7dfbe0' };

const cache = new Map<string, HTMLImageElement>();
function sprite(look: Look, part: 'legs' | 'body' | 'arm') {
  const key = look + part;
  let img = cache.get(key);
  if (!img) { img = new Image(); img.src = svgUrl(layerSvg(look, part)); cache.set(key, img); }
  return img;
}

interface Bit { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; kind: 'spark' | 'puff' | 'ring' | 'text' | 'star'; text?: string }
interface Shot { x: number; y: number; to: () => { x: number; y: number }; t: number; dur: number; color: string; big: boolean; done: () => void; px: number; py: number }
export interface Actor { look: Look; side: 'left' | 'right'; recoil: number; hurt: number; flash: number; power: number; down: number; scale: number; robot?: boolean; dx: number }
export interface GhostView { id: number; x: number; y: number; kind: number; size: number; hurt: number; word?: string; typed?: number; active?: boolean; dying?: boolean; alpha?: number }

export class Stage {
  W = 1280; H = 720; ground = 600;
  /** World units per screen pixel on a very low screen, otherwise 0. */
  private strip = 0;
  t = 0; actors: Actor[] = []; ghosts: GhostView[] = [];
  shakeOn = true;
  private ctx: CanvasRenderingContext2D; private k = 1; private bits: Bit[] = []; private shots: Shot[] = [];
  private shake = 0; private back: HTMLCanvasElement | null = null; private red = 0; private freeze = 0;
  private calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private canvas: HTMLCanvasElement, public mood: Mood = 'night') { this.ctx = canvas.getContext('2d')!; this.resize(); }

  resize() {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1, dpr = Math.min(2, window.devicePixelRatio || 1);
    // Always show at least 860x480 world units, so a phone sees both sides of the fight.
    const s = Math.min(w / 860, h / 480, Math.max(w / 1500, h / 760));
    this.W = w / s; this.H = h / s; this.k = s * dpr;
    // A phone held sideways with its keyboard open leaves a strip: words keep a readable size and stay below the top bar.
    this.strip = h < 260 ? 1 / s : 0;
    this.ground = this.H - Math.min(96, this.H * 0.14);
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch || !this.back) { this.canvas.width = cw; this.canvas.height = ch; this.paintBack(); }
  }

  actor(look: Look, side: 'left' | 'right', scale = 0.8, robot = false): Actor {
    const a: Actor = { look, side, recoil: 0, hurt: 0, flash: 0, power: 0, down: 0, scale, robot, dx: 0 };
    this.actors.push(a);
    return a;
  }
  private origin(a: Actor) { const w = FRAME.w * a.scale; return { x: a.dx + (a.side === 'left' ? Math.max(6, this.W * 0.045) : this.W - Math.max(6, this.W * 0.045) - w), y: this.ground + 26 * a.scale - FRAME.h * a.scale + 14 }; }
  private point(a: Actor, px: number, py: number) { const o = this.origin(a); return { x: o.x + (a.side === 'left' ? px : FRAME.w - px) * a.scale, y: o.y + py * a.scale }; }
  muzzle(a: Actor) { return this.point(a, MUZZLE.x, MUZZLE.y); }
  chest(a: Actor) { return this.point(a, 185, 190); }
  /** Where a ghost stands: 0 is the right edge, 1 is the player's gun. */
  ghostSpot(pos: number, lane: number, id: number) {
    const from = this.W + 70, to = this.W * 0.045 + FRAME.w * (this.actors[0]?.scale ?? 0.8) + 20;
    const top = this.strip ? 100 * this.strip : this.H * 0.36, span = this.strip ? Math.max(0, this.H - 12 * this.strip - top) : Math.max(90, this.ground - 70 - top);
    // A quick entrance, then a steady drift, so new ghosts are fought in view and not at the edge.
    pos += 0.2 * Math.min(1, pos / 0.045) * (1 - pos);
    const e = this.strip ? 0 : Math.max(0, (pos - 0.7) / 0.3), y = top + (span * lane) / 2;
    return { x: from + (to - from) * pos, y: y + (this.chest(this.actors[0]).y - y) * e * e + Math.sin(this.t * 2 + id) * 7 };
  }

  fire(a: Actor, to: () => { x: number; y: number }, done: () => void, big = false) {
    a.recoil = 1; a.flash = 1;
    const m = this.muzzle(a), d = to();
    this.shots.push({ x: m.x, y: m.y, px: m.x, py: m.y, to, t: 0, dur: Math.min(0.2, Math.max(0.07, Math.hypot(d.x - m.x, d.y - m.y) / 5200)), color: a.robot ? '#ff7a6b' : GLOW[a.look], big, done });
    const dir = a.side === 'left' ? 1 : -1;
    this.bits.push({ x: m.x - dir * 60, y: m.y - 14, vx: -dir * 130, vy: -220, life: 0, max: 0.6, size: 5, color: '#ffd45e', kind: 'star' });
  }
  burst(x: number, y: number, color: string, n = 8, power = 1) {
    if (this.calm) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 7, v = (90 + Math.random() * 280) * power;
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0, max: 0.25 + Math.random() * 0.35, size: 3 + Math.random() * 5 * power, color, kind: 'spark' });
    }
  }
  pop(x: number, y: number, kind: number) {
    const c = GHOSTS[kind];
    this.burst(x, y, c[2], 16, 1.5); this.ring(x, y, c[2], 74);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3; this.bits.push({ x: x + Math.cos(a) * 22, y: y + Math.sin(a) * 22, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90 - 50, life: 0, max: 0.6, size: 20 + Math.random() * 12, color: c[0], kind: 'puff' }); }
    this.jolt(0.35);
  }
  ring(x: number, y: number, color: string, size = 50) { this.bits.push({ x, y, vx: 0, vy: 0, life: 0, max: 0.35, size, color, kind: 'ring' }); }
  text(x: number, y: number, text: string, color: string, size = 34) { this.bits = this.bits.filter(b => b.kind !== 'text' || b.text !== text); this.bits.push({ x, y, vx: 0, vy: -70, life: 0, max: 0.8, size, color, kind: 'text', text }); }
  jolt(p: number) { if (this.shakeOn && !this.calm) this.shake = Math.max(this.shake, p); }
  hurtScreen() { this.red = 1; this.jolt(1); }
  hold(s: number) { if (!this.calm) this.freeze = s; }

  frame(dt: number) {
    if (this.freeze > 0) { this.freeze -= dt; dt *= 0.12; }
    this.t += dt;
    const c = this.ctx, k = this.k;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (this.back) c.drawImage(this.back, 0, 0);
    const sh = this.shake * 9; this.shake = Math.max(0, this.shake - dt * 4);
    c.setTransform(k, 0, 0, k, (Math.random() - 0.5) * sh * k, (Math.random() - 0.5) * sh * k);
    this.fog(0.35);
    for (const a of this.actors) this.drawActor(a, dt);
    for (const g of [...this.ghosts].sort((a, b) => Number(!!a.active) - Number(!!b.active))) this.drawGhost(g);
    this.drawShots(dt); this.drawBits(dt);
    this.fog(0.5, true);
    for (const g of this.ghosts) if (g.word && !g.dying && !g.active) this.label(g);
    for (const g of this.ghosts) if (g.word && !g.dying && g.active) this.label(g);
    if (this.red > 0) { c.setTransform(1, 0, 0, 1, 0, 0); const g = c.createLinearGradient(0, 0, this.canvas.width * 0.5, 0); g.addColorStop(0, `rgba(255,60,60,${this.red * 0.55})`); g.addColorStop(1, 'rgba(255,60,60,0)'); c.fillStyle = g; c.fillRect(0, 0, this.canvas.width, this.canvas.height); this.red = Math.max(0, this.red - dt * 2.4); }
  }

  private glow(x: number, y: number, r: number, color: string, o: number) {
    const c = this.ctx, g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = o; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
  }

  private drawActor(a: Actor, dt: number) {
    const c = this.ctx, o = this.origin(a), s = a.scale, col = a.robot ? '#ff7a6b' : GLOW[a.look];
    a.recoil = Math.max(0, a.recoil - dt * 9); a.flash = Math.max(0, a.flash - dt * 16); a.hurt = Math.max(0, a.hurt - dt * 5);
    const bob = Math.sin(this.t * 3 + (a.side === 'left' ? 0 : 1.4)) * 2.6, feet = this.point(a, 165, 446), mid = this.chest(a);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(feet.x, this.ground + 24 * s, 120 * s, 15 * s, 0, 0, 7); c.fill();
    if (a.power > 0.05 && !a.down) this.aura(a, feet, col);
    c.save();
    c.translate(o.x + (a.side === 'right' ? FRAME.w * s : 0), o.y); c.scale(a.side === 'right' ? -s : s, s);
    if (a.down) { a.down = Math.min(1, a.down + dt * 2.2); c.translate(150, 450); c.rotate(-a.down * a.down * 1.35); c.translate(-150, -450 + a.down * 18); }
    c.translate(-a.hurt * 14 - a.recoil * 5, 0);
    if (a.hurt > 0.5) c.filter = 'brightness(2.2) saturate(.4)';
    else if (a.robot) c.filter = 'hue-rotate(165deg) saturate(1.1)';
    c.drawImage(sprite(a.look, 'legs'), 0, 0, FRAME.w, FRAME.h);
    c.translate(0, bob);
    c.drawImage(sprite(a.look, 'body'), 0, 0, FRAME.w, FRAME.h);
    c.translate(SHOULDER.x - a.recoil * 11, SHOULDER.y + bob * 0.5); c.rotate(-a.recoil * 0.07);
    c.drawImage(sprite(a.look, 'arm'), -SHOULDER.x, -SHOULDER.y, FRAME.w, FRAME.h);
    c.filter = 'none';
    if (a.flash > 0) {
      const f = a.flash, r = 34 + f * 34; c.translate(MUZZLE.x - SHOULDER.x + 4, MUZZLE.y - SHOULDER.y); c.rotate(this.t * 40);
      c.fillStyle = col; this.starPath(r, r * 0.35, 7); c.fill(); c.fillStyle = '#fff'; this.starPath(r * 0.55, r * 0.22, 7); c.fill();
    }
    c.restore();
    if (a.flash > 0) { const m = this.muzzle(a); this.glow(m.x, m.y, 170, col, a.flash * 0.75); this.glow(mid.x, mid.y, 130, col, a.flash * 0.2); }
  }

  /** Energy flames that grow with the combo. */
  private aura(a: Actor, feet: { x: number; y: number }, col: string) {
    const c = this.ctx, s = a.scale, p = a.power, h = FRAME.h * s * (0.7 + 0.45 * p);
    this.glow(feet.x, feet.y - 180 * s, 270 * s, col, 0.28 * p);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4, x = feet.x + u * 118 * s, w = 34 * s, hh = h * (1 - Math.abs(u) * 0.55) * (0.78 + 0.22 * Math.sin(this.t * (9 + (i % 3) * 2) + i * 1.9)), sway = Math.sin(this.t * 6 + i) * 16 * s;
      const g = c.createLinearGradient(0, feet.y, 0, feet.y - hh); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.3 * p; c.fillStyle = g; c.beginPath(); c.moveTo(x - w, feet.y);
      c.quadraticCurveTo(x - w * 1.1, feet.y - hh * 0.45, x + sway, feet.y - hh); c.quadraticCurveTo(x + w * 1.1, feet.y - hh * 0.45, x + w, feet.y); c.fill();
    }
    c.restore();
    c.strokeStyle = col; c.globalAlpha = 0.55 * p; c.lineWidth = 4; c.beginPath(); c.ellipse(feet.x, this.ground + 22 * s, (126 + 10 * Math.sin(this.t * 8)) * s, 19 * s, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
    if (Math.random() < p * 0.35) this.bits.push({ x: feet.x + (Math.random() - 0.5) * 230 * s, y: feet.y, vx: 0, vy: -160 - Math.random() * 160, life: 0, max: 0.8, size: 5, color: col, kind: 'spark' });
  }
  private starPath(r: number, q: number, n: number) { const c = this.ctx; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, d = i % 2 ? q : r; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.closePath(); }

  drawGhost(g: GhostView) {
    const c = this.ctx, [light, shade, eye] = GHOSTS[g.kind], t = this.t * 5 + g.id * 1.7, r = g.size;
    g.hurt = Math.max(0, g.hurt - 0.09);
    this.glow(g.x, g.y, r * 2.4, eye, 0.28);
    c.save(); c.globalAlpha = g.alpha ?? 1; c.translate(g.x + g.hurt * 12, g.y); c.scale(1 + g.hurt * 0.12, 1 - g.hurt * 0.1); c.lineJoin = 'round';
    const outline = () => {
      c.beginPath(); c.moveTo(-r, r * 0.1); c.bezierCurveTo(-r, -r * 1.35, r, -r * 1.35, r, r * 0.1);
      // the tail streams to the right, away from the player
      c.bezierCurveTo(r * 1.05, r * 0.6, r * 1.3, r * 0.8, r * (1.75 + 0.1 * Math.sin(t)), r * (0.75 + 0.14 * Math.sin(t)));
      c.quadraticCurveTo(r * 1.25, r * 1.25, r * 0.72, r * (1.02 + 0.06 * Math.sin(t + 1)));
      c.quadraticCurveTo(r * 0.5, r * (1.42 + 0.08 * Math.sin(t + 2)), r * 0.12, r * 1.05);
      c.quadraticCurveTo(-r * 0.2, r * (1.4 + 0.08 * Math.sin(t + 3)), -r * 0.5, r * 1.0); c.quadraticCurveTo(-r * 0.95, r * 1.1, -r, r * 0.1); c.closePath();
    };
    outline(); c.fillStyle = g.hurt > 0.5 ? '#fff' : light; c.fill(); c.save(); c.clip();
    if (g.hurt <= 0.5) { c.fillStyle = shade; c.beginPath(); c.ellipse(r * 1.15, r * 0.35, r * 0.95, r * 1.5, 0.2, 0, 7); c.fill(); }
    c.restore(); outline(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
    // arms
    for (const y of [0.28, 0.5]) { const yy = r * y + Math.sin(t + y * 9) * 4, x = -r * (y === 0.28 ? 1.28 : 1.05); c.beginPath(); c.ellipse(x, yy, r * 0.32, r * 0.17, -0.25, 0, 7); c.fillStyle = light; c.fill(); c.lineWidth = 5; c.stroke(); }
    // angry eyes and mouth
    c.fillStyle = INK;
    if (g.dying) { c.lineWidth = 6; for (const x of [-0.55, 0.12]) { c.beginPath(); c.moveTo(r * (x - 0.14), -r * 0.5); c.lineTo(r * (x + 0.14), -r * 0.2); c.moveTo(r * (x + 0.14), -r * 0.5); c.lineTo(r * (x - 0.14), -r * 0.2); c.stroke(); } }
    else for (const [x, dir] of [[-0.55, 1], [0.12, -1]]) { c.beginPath(); c.moveTo(r * (x - 0.24), -r * (0.42 + 0.14 * dir)); c.lineTo(r * (x + 0.24), -r * (0.42 - 0.14 * dir)); c.quadraticCurveTo(r * (x + 0.2), -r * 0.05, r * x, -r * 0.06); c.quadraticCurveTo(r * (x - 0.22), -r * 0.08, r * (x - 0.24), -r * (0.42 + 0.14 * dir)); c.fill(); c.fillStyle = eye; c.beginPath(); c.arc(r * (x - 0.03), -r * 0.21, r * 0.085, 0, 7); c.fill(); c.fillStyle = INK; }
    c.beginPath(); c.moveTo(-r * 0.62, r * 0.14); c.quadraticCurveTo(-r * 0.2, r * (0.3 + 0.05 * Math.sin(t)), r * 0.22, r * 0.12); c.quadraticCurveTo(r * 0.12, r * 0.62, -r * 0.2, r * 0.62); c.quadraticCurveTo(-r * 0.55, r * 0.6, -r * 0.62, r * 0.14); c.fill();
    c.fillStyle = '#fff'; for (const x of [-0.42, 0.02]) { c.beginPath(); c.moveTo(r * (x - 0.09), r * 0.2); c.lineTo(r * (x + 0.09), r * 0.2); c.lineTo(r * x, r * 0.37); c.fill(); }
    c.restore();
  }

  private label(g: GhostView) {
    const c = this.ctx, word = g.word!, typed = g.typed ?? 0, size = this.strip ? (g.active ? 17 : 15) * this.strip : g.active ? 34 : 28;
    c.font = `700 ${size}px "Chakra Petch", sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'left';
    const w = c.measureText(word).width, bw = w + 30, bh = size + 18;
    const x = Math.min(Math.max(g.x - bw / 2, 8), this.W - bw - 8), y = g.y - g.size - bh - 8;
    c.beginPath(); c.roundRect(x, y, bw, bh, 10); c.fillStyle = g.active ? '#fff7e4' : INK; c.fill(); c.lineWidth = 4; c.strokeStyle = g.active ? '#ffd45e' : '#3c5a62'; c.stroke();
    const a = word.slice(0, typed), aw = c.measureText(a).width;
    c.fillStyle = g.active ? '#b7a98a' : '#ffd45e'; c.fillText(a, x + 15, y + bh / 2 + 2); c.fillStyle = g.active ? INK : '#fff'; c.fillText(word.slice(typed), x + 15 + aw, y + bh / 2 + 2);
    if (g.active) { c.fillStyle = '#ff6b3d'; const nw = c.measureText(word[typed] ?? '').width; c.fillRect(x + 15 + aw, y + bh - 8, nw, 4); }
  }

  private drawShots(dt: number) {
    const c = this.ctx;
    for (const s of [...this.shots]) {
      s.t += dt; const u = Math.min(1, s.t / s.dur), d = s.to(), x = s.x + (d.x - s.x) * u, y = s.y + (d.y - s.y) * u;
      const len = s.big ? 150 : 95, dx = d.x - s.x, dy = d.y - s.y, l = Math.hypot(dx, dy) || 1, bx = x - (dx / l) * len, by = y - (dy / l) * len;
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      const g = c.createLinearGradient(bx, by, x, y); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, s.color);
      c.strokeStyle = g; c.lineWidth = s.big ? 20 : 12; c.beginPath(); c.moveTo(bx, by); c.lineTo(x, y); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = s.big ? 8 : 5; c.beginPath(); c.moveTo(x - (dx / l) * len * 0.35, y - (dy / l) * len * 0.35); c.lineTo(x, y); c.stroke(); c.restore();
      this.glow(x, y, s.big ? 90 : 55, s.color, 0.8);
      if (u >= 1) { this.shots.splice(this.shots.indexOf(s), 1); this.burst(d.x, d.y, s.color, s.big ? 12 : 6, s.big ? 1.3 : 0.8); this.ring(d.x, d.y, s.color, s.big ? 56 : 28); s.done(); }
    }
  }
  private drawBits(dt: number) {
    const c = this.ctx;
    this.bits = this.bits.filter(b => (b.life += dt) < b.max).slice(-260);
    for (const b of this.bits) {
      const u = b.life / b.max; b.x += b.vx * dt; b.y += b.vy * dt; if (b.kind === 'spark' || b.kind === 'star') b.vy += 420 * dt;
      c.save(); c.globalAlpha = 1 - u * u;
      if (b.kind === 'spark') { c.globalCompositeOperation = 'lighter'; c.strokeStyle = b.color; c.lineWidth = b.size * (1 - u); c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035); c.stroke(); }
      else if (b.kind === 'star') { c.translate(b.x, b.y); c.rotate(b.life * 14); c.fillStyle = b.color; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.rect(-3, -6, 6, 12); c.fill(); c.stroke(); }
      else if (b.kind === 'puff') { c.fillStyle = b.color; c.beginPath(); c.arc(b.x, b.y, b.size * (1 - u * 0.7), 0, 7); c.fill(); }
      else if (b.kind === 'ring') { c.strokeStyle = b.color; c.lineWidth = 9 * (1 - u); c.beginPath(); c.arc(b.x, b.y, b.size * (0.3 + u), 0, 7); c.stroke(); }
      else { c.font = `400 ${b.size}px "Dela Gothic One", sans-serif`; c.textAlign = 'center'; c.lineWidth = 9; c.lineJoin = 'round'; c.strokeStyle = INK; c.strokeText(b.text!, b.x, b.y); c.fillStyle = b.color; c.fillText(b.text!, b.x, b.y); }
      c.restore();
    }
  }
  private fog(o: number, front = false) {
    const c = this.ctx, y = front ? this.H - 14 : this.ground + 2; c.save(); c.globalAlpha = o * 0.3; c.fillStyle = this.mood === 'night' ? '#9fe3d2' : '#ffc9a0';
    for (let i = 0; i < 7; i++) { const x = ((((i * 0.19 + this.t * (front ? 0.02 : 0.011)) % 1.3) + 1.3) % 1.3 - 0.15) * this.W; c.beginPath(); c.ellipse(x, y + (i % 3) * 7, 210, front ? 26 : 15, 0, 0, 7); c.fill(); }
    c.restore();
  }

  /** The still backdrop, painted once per size. */
  private paintBack() {
    const b = this.back ?? (this.back = document.createElement('canvas')), k = this.k, W = this.W, H = this.H, gy = this.ground;
    b.width = this.canvas.width; b.height = this.canvas.height;
    const c = b.getContext('2d')!; c.scale(k, k);
    const sky = c.createLinearGradient(0, 0, 0, gy); SKY[this.mood].forEach((s, i) => sky.addColorStop([0, 0.42, 0.78, 1][i], s)); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { c.globalAlpha = 0.2 + r() * 0.6; c.beginPath(); c.arc(r() * W, r() * gy * 0.55, 0.8 + r() * 1.5, 0, 7); c.fill(); } c.globalAlpha = 1;
    // moon with halo rings
    const mx = W * 0.56, my = gy * 0.4, mr = Math.min(132, gy * 0.26);
    for (const [q, o] of [[1.9, 0.07], [1.5, 0.1], [1.2, 0.16]]) { c.globalAlpha = o; c.fillStyle = '#ffe9b0'; c.beginPath(); c.arc(mx, my, mr * q, 0, 7); c.fill(); } c.globalAlpha = 1;
    c.fillStyle = '#ffe9b0'; c.beginPath(); c.arc(mx, my, mr, 0, 7); c.fill(); c.fillStyle = '#f3cf86'; for (const [x, y, q] of [[-0.35, -0.2, 0.2], [0.3, 0.25, 0.26], [0.1, -0.5, 0.12], [-0.25, 0.45, 0.13]]) { c.beginPath(); c.arc(mx + x * mr, my + y * mr, q * mr, 0, 7); c.fill(); }
    const cloud = (x: number, y: number, s: number, o: number) => { c.globalAlpha = o; c.fillStyle = this.mood === 'night' ? '#5fb3a5' : '#ff9d76'; c.beginPath(); for (const [dx, dy, q] of [[0, 0, 28], [44, -14, 44], [96, -2, 36], [140, 6, 22]]) { c.moveTo(x + (dx + q) * s, y + dy * s); c.arc(x + dx * s, y + dy * s, q * s, 0, 2 * Math.PI); } c.rect(x, y, 140 * s, 28 * s); c.fill(); c.globalAlpha = 1; };
    cloud(W * 0.08, gy * 0.34, 1, 0.28); cloud(W * 0.72, gy * 0.5, 1.25, 0.24); cloud(W * 0.4, gy * 0.6, 0.9, 0.2);
    const [h1, h2, h3] = HILL[this.mood], lit = '#ffd45e';
    c.fillStyle = h1; c.beginPath(); c.moveTo(0, gy); for (let x = 0; x <= W + 40; x += 40) c.lineTo(x, gy - 120 - 46 * Math.sin(x / 190) - 22 * Math.sin(x / 71)); c.lineTo(W, gy); c.fill();
    // crooked town
    const house = (x: number, w: number, h: number, col: string, win: number) => {
      c.fillStyle = col; const y = gy - h, tilt = (r() - 0.5) * 12;
      c.beginPath(); c.moveTo(x, gy); c.lineTo(x + tilt, y); c.lineTo(x - 9 + tilt, y); c.lineTo(x + w / 2 + tilt * 1.6, y - w * (0.5 + r() * 0.45)); c.lineTo(x + w + 9 + tilt, y); c.lineTo(x + w + tilt, y); c.lineTo(x + w, gy); c.fill();
      c.fillRect(x + w * 0.68 + tilt, y - w * 0.42, 11, w * 0.4);
      c.fillStyle = lit; for (let i = 0; i < win; i++) if (r() > 0.35) { c.globalAlpha = 0.75; c.beginPath(); c.roundRect(x + w * (0.2 + 0.36 * (i % 2)) + tilt * 0.7, y + 16 + Math.floor(i / 2) * 34, 14, 20, [7, 7, 0, 0]); c.fill(); c.globalAlpha = 1; }
    };
    for (let x = -20; x < W;) { const w = 60 + r() * 46; house(x, w, 90 + r() * 90, h2, 4); x += w + 14 + r() * 40; }
    c.fillStyle = h3;
    const tree = (x: number, s: number) => { c.strokeStyle = h3; c.lineCap = 'round'; const br = (x0: number, y0: number, a: number, l: number, w: number) => { if (w < 1.4) return; const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + (r() - 0.5) * 18, (y0 + y1) / 2, x1, y1); c.stroke(); br(x1, y1, a - 0.35 - r() * 0.4, l * 0.72, w * 0.62); br(x1, y1, a + 0.3 + r() * 0.4, l * 0.7, w * 0.6); }; br(x, gy + 6, -1.57, 74 * s, 20 * s); };
    tree(W * 0.3, 1.05); tree(W * 0.93, 1.35); if (W > 1100) tree(W * 0.66, 0.8);
    for (const [u, s] of [[0.42, 1], [0.49, 0.8], [0.76, 1.05], [0.84, 0.85]]) { const x = W * u, w = 40 * s, h = 54 * s; c.fillStyle = h3; c.beginPath(); c.roundRect(x, gy - h, w, h + 6, [w / 2, w / 2, 0, 0]); c.fill(); }
    c.strokeStyle = h3; c.lineWidth = 5; for (let x = 8; x < W; x += 30) { c.beginPath(); c.moveTo(x, gy + 4); c.lineTo(x, gy - 32 - (x % 60 < 30 ? 6 : 0)); c.stroke(); } c.beginPath(); c.moveTo(0, gy - 24); c.lineTo(W, gy - 24); c.moveTo(0, gy - 9); c.lineTo(W, gy - 9); c.stroke();
    const [g1, g2] = GROUND[this.mood], gr = c.createLinearGradient(0, gy, 0, H); gr.addColorStop(0, g1); gr.addColorStop(1, g2); c.fillStyle = gr; c.fillRect(0, gy, W, H - gy);
    c.fillStyle = INK; c.globalAlpha = 0.35; c.fillRect(0, gy, W, 5); c.globalAlpha = 0.16; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(r() * W, gy + 16 + r() * (H - gy), 20 + r() * 40, 4 + r() * 4, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
  }
}
