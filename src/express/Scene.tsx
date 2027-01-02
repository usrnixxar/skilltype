import { useEffect, useMemo, useRef, useState } from 'react';
import { BREAKS, CANNON, CHIMNEY, clouds, COLOURS, far, rock, ties, town, TRAIN, TRAIN_SCALE, train, WIDTH } from './art';
import { play } from './audio';
import type { Journey } from './game';
import type { Lang } from './words';

const wobble = (t: number) => t / 14;
const PUFFS = 7, ROCKS = 3, BULLETS = 8, html = (s: string) => ({ dangerouslySetInnerHTML: { __html: s } });

interface Bit { el: SVGElement; x: number; y: number; vx: number; vy: number; turn: number; spin: number; age: number; kind: 'piece' | 'splinter' | 'dust' }
/** One boulder on the track. It loses pieces with every hit and flies apart with the last one. */
class Boulder {
  n = -1; gone = false; private flying: Bit[] = []; private off = 0; private knock = 0; private pieces; private splinters; private dust; private whole; private shade;
  constructor(private el: SVGGElement) {
    const all = (s: string) => [...el.querySelectorAll<SVGElement>(s)];
    this.pieces = all('.piece'); this.splinters = all('.splinter'); this.dust = all('.dust'); this.whole = all('.whole')[0]; this.shade = all('.shade')[0];
  }
  place(n: number) {
    this.n = n; this.gone = false; this.off = 0; this.flying = []; this.knock = 0;
    for (const p of this.pieces) { p.style.visibility = ''; p.removeAttribute('transform'); p.classList.remove('loose'); }
    for (const p of [...this.splinters, ...this.dust]) p.style.visibility = 'hidden';
    this.whole.style.visibility = this.shade.style.visibility = '';
  }
  private throw(el: SVGElement, kind: Bit['kind'], power: number, x = 0, y = 0) {
    el.style.visibility = 'visible'; const r = Math.random;
    this.flying.push({ el, kind, x, y, age: 0, turn: 0, spin: (r() - 0.5) * 900, vx: (kind === 'dust' ? 120 : 330) * (r() - 0.32) * power, vy: -(kind === 'dust' ? 90 : 330 + r() * 420) * power });
  }
  hit(share: number) {
    if (this.gone) return;
    this.knock = 1;
    if (share >= 1) { this.blast(); return; }
    // Cracks run ahead of the pieces that fall off, so the damage always shows how much of the word is typed.
    BREAKS.slice(0, Math.ceil(share * 10)).forEach(i => this.pieces[i].classList.add('loose'));
    const falls = Math.floor(share * 7);
    if (falls) { this.whole.style.visibility = 'hidden'; this.pieces.forEach(p => p.classList.add('loose')); }
    while (this.off < falls) this.throw(this.pieces[BREAKS[this.off++]], 'piece', 0.55);
    for (const s of this.splinters.filter(s => s.style.visibility === 'hidden').slice(0, 2)) this.throw(s, 'splinter', 0.6, -70, -70);
  }
  blast() {
    if (this.gone) return;
    this.gone = true; this.whole.style.visibility = this.shade.style.visibility = 'hidden';
    for (; this.off < BREAKS.length; this.off++) { const p = this.pieces[BREAKS[this.off]]; p.classList.add('loose'); this.throw(p, 'piece', 1.25); }
    this.flying = this.flying.filter(f => f.kind === 'piece');
    for (const s of this.splinters) this.throw(s, 'splinter', 1.4, (Math.random() - 0.5) * 90, -30 - Math.random() * 70);
    for (const d of this.dust) this.throw(d, 'dust', 1, (Math.random() - 0.5) * 120, -20 - Math.random() * 60);
  }
  move(x: number, dt: number) {
    this.knock = Math.max(0, this.knock - dt * 9); this.el.setAttribute('transform', `translate(${x + this.knock * 7} 0)`);
    this.flying = this.flying.filter(f => {
      f.age += dt;
      if (f.kind === 'dust') {
        const u = f.age / 0.8; f.x += f.vx * dt; f.y += f.vy * dt; if (u >= 1) { f.el.style.visibility = 'hidden'; return false; }
        f.el.setAttribute('cx', String(f.x)); f.el.setAttribute('cy', String(f.y)); f.el.setAttribute('r', String(22 + u * 46)); f.el.setAttribute('opacity', String(0.75 * (1 - u))); return true;
      }
      f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.turn += f.spin * dt; if (f.y > 190) { f.el.style.visibility = 'hidden'; return false; }
      f.el.setAttribute('transform', `translate(${f.x} ${f.y})`); (f.el.firstElementChild as SVGElement).style.transform = `rotate(${f.turn}deg)`; return true;
    });
  }
}

/** The train, the land and the rocks. Without a journey the train simply runs. */
export function Scene({ lang, journey, moving = true }: { lang: Lang; journey?: Journey; moving?: boolean }) {
  const svg = useRef<SVGSVGElement>(null), [size, setSize] = useState({ w: 1280, h: 720 });
  const mirrored = lang === 'ur', c = COLOURS[lang], now = useRef({ journey, moving }); now.current = { journey, moving };
  const art = useMemo(() => ({ far: html(far(lang)), town: html(town(lang)), clouds: html(clouds()), ties: html(ties()), train: html(train(mirrored)), rock: html(rock()) }), [lang, mirrored]);
  useEffect(() => {
    const el = svg.current!.parentElement!, fit = () => {
      const s = Math.max(0.42, Math.min(el.clientHeight / 720, el.clientWidth / 620)) || 1;
      setSize({ w: Math.max(1, el.clientWidth) / s, h: Math.max(1, el.clientHeight) / s });
    };
    fit(); const r = new ResizeObserver(fit); r.observe(el); return () => r.disconnect();
  }, []);
  const { w, h } = size, rail = h - Math.min(160, h * 0.21), nose = Math.min(40 + TRAIN * TRAIN_SCALE, w * (w < 900 ? 0.47 : 0.56)), stop = nose + 108;
  const muzzle = nose + (CANNON.x - TRAIN) * TRAIN_SCALE, room = Math.max(240, w - stop + 80);
  useEffect(() => { journey?.see(room); }, [journey, room]);
  useEffect(() => {
    const root = svg.current!, one = (s: string) => root.querySelector<SVGGElement>(s)!, all = (s: string) => [...root.querySelectorAll<SVGElement>(s)];
    const layers: [SVGGElement, number, number][] = [[one('.far'), 0.12, WIDTH], [one('.town'), 0.38, WIDTH], [one('.clouds'), 0.05, WIDTH], [one('.ties'), 1, 52]];
    const body = one('.train'), puffs = all('.puff'), boulders = all('.rock').map(r => new Boulder(r as SVGGElement)), cannon = one('.cannon'), flash = one('.flash');
    // A bullet follows its rock, which moves while it flies.
    const shots = all('.bullet').map(el => ({ el, rock: -1, share: 0, t: 0, length: 1 })), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let fired = 0, seen: Journey | undefined, kick = 0, jolt = 0;
    let frame = 0, last = performance.now(), idle = 0, steam = 0, chug = 0, before = 0;
    const loop = (t: number) => {
      const dt = Math.min(0.05, Math.max(0, t - last) / 1000); last = t;
      const { journey: j, moving: on } = now.current;
      if (on) { if (j) j.update(dt); else idle += 170 * dt; }
      const at = j ? j.travelled : idle, went = at - before; before = at;
      for (const [el, share, length] of layers) el.setAttribute('transform', `translate(${-((at * share) % length)} 0)`);
      body.style.setProperty('--turn', `${(at / TRAIN_SCALE / 24) * 57.3}deg`); body.classList.toggle('moving', went > 0.01);
      if (on) steam += dt * (0.25 + Math.min(1, Math.max(0, went / Math.max(dt, 0.001)) / 400) * 0.5);
      puffs.forEach((p, i) => { const u = (steam + i / PUFFS) % 1; p.setAttribute('cx', String(CHIMNEY.x - u * 300)); p.setAttribute('cy', String(CHIMNEY.y - Math.sqrt(u) * 70)); p.setAttribute('r', String(16 + u * 30)); p.setAttribute('opacity', String((1 - u) * 0.95)); });
      if (j) {
        if (j !== seen) { seen = j; fired = j.shots.length; boulders.forEach(b => { b.n = -1; }); shots.forEach(b => { b.rock = -1; b.el.style.visibility = 'hidden'; }); }
        const where = (n: number) => stop + j.rocks[n].at - j.travelled, step = on ? dt : 0;
        boulders.forEach((b, slot) => {
          // Three drawn rocks are used again and again.
          let n = -1; for (let q = Math.max(0, j.rocks.length - ROCKS); q < j.rocks.length; q++) if (q % ROCKS === slot) n = q;
          if (n < 0) { all('.rock')[slot].style.visibility = 'hidden'; return; }
          if (b.n !== n) { all('.rock')[slot].style.visibility = ''; b.place(n); }
          // After a crash the rock is cleared without a shot.
          if (j.rocks[n].gone && !b.gone && !shots.some(x => x.rock === n) && !j.shots.slice(fired).some(x => x.rock === n)) { b.blast(); play.blast(); jolt = 1; }
          b.move(where(n), step);
        });
        for (; fired < j.shots.length; fired++) {
          const { rock: n, share } = j.shots[fired], b = shots.find(x => x.rock < 0) ?? shots[0];
          b.rock = n; b.share = share; b.t = 0; b.length = 0.07 + Math.max(0, where(n) - muzzle) / 5200; kick = 1;
        }
        for (const b of shots) {
          if (b.rock < 0) continue;
          b.t += step; const u = Math.min(1, b.t / b.length), target = where(b.rock) - 74, x = muzzle + (target - muzzle) * u;
          b.el.style.visibility = 'visible'; b.el.setAttribute('transform', `translate(${x} ${CANNON.y * TRAIN_SCALE - 8 * Math.sin(u * 3)})`);
          if (u < 1) continue;
          const at = boulders.find(r => r.n === b.rock); at?.hit(b.share); if (b.share >= 1) { play.blast(); jolt = 1; } else play.hit();
          b.rock = -1; b.el.style.visibility = 'hidden';
        }
      }
      kick = Math.max(0, kick - dt * 11); jolt = Math.max(0, jolt - dt * 3.4);
      cannon.style.transform = `translateX(${-kick * 13}px)`; flash.setAttribute('opacity', String(kick > 0.45 ? 1 : 0));
      root.style.transform = jolt && !calm ? `translate(${Math.sin(wobble(t)) * jolt * 7}px, ${Math.cos(wobble(t) * 1.3) * jolt * 5}px) scale(1.012)` : '';
      if (j && on) { chug += went; if (chug > 120) { chug %= 120; play.chug(); } }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop); return () => cancelAnimationFrame(frame);
  }, [art, stop]);
  const sun = { x: w * 0.64, y: h * 0.32 };
  return <svg ref={svg} className="scene" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id={`sky-${lang}`} x2="0" y2="1"><stop stopColor={c.sky[0]} /><stop offset=".62" stopColor={c.sky[1]} /><stop offset=".86" stopColor={c.sky[2]} /></linearGradient></defs>
    <rect width={w} height={h} fill={`url(#sky-${lang})`} />
    <g transform={mirrored ? `translate(${w} 0) scale(-1 1)` : undefined}>
      {[[0.3, 0.18], [0.21, 0.3], [0.13, 1]].map(([r, o]) => <circle key={r} cx={sun.x} cy={sun.y} r={Math.min(h, w) * r} fill={c.sun} opacity={o} />)}
      <g className="clouds" {...art.clouds} />
      <g transform={`translate(0 ${rail})`}><g className="far" {...art.far} /><g className="town" {...art.town} />
        <rect y="-38" width={w} height={h} fill={c.ground} /><path d={`M0 34Q${w / 2} 14 ${w} 38V${h}H0Z`} fill={c.dirt} />
        <g className="ties" {...art.ties} /><rect x="-4" y="-8" width={w + 8} height="9" fill="#4a5a68" stroke="#14202b" strokeWidth="3" />
        {journey && Array.from({ length: ROCKS }, (_, i) => <g key={i} className="rock" style={{ visibility: 'hidden' }} {...art.rock} />)}
        {Array.from({ length: BULLETS }, (_, i) => <g key={i} className="bullet" style={{ visibility: 'hidden' }}><path d="M-64 0L-6-7V7Z" fill="#ffd45e" opacity=".55" /><ellipse rx="15" ry="7.5" fill="#fff6d0" stroke="#14202b" strokeWidth="3" /></g>)}
        <g transform={`translate(${nose - TRAIN * TRAIN_SCALE} 0) scale(${TRAIN_SCALE})`}>{Array.from({ length: PUFFS }, (_, i) => <circle key={i} className="puff" fill="#fff" />)}<g className="train" {...art.train} /><path className="flash" opacity="0" transform={`translate(${CANNON.x + 6} ${CANNON.y})`} d="M0-9L22-34L26-12L62-16L38 2L60 24L26 14L16 36L0 10Z" fill="#ffe27a" stroke="#14202b" strokeWidth="5" strokeLinejoin="round" /></g>
      </g>
    </g>
  </svg>;
}
