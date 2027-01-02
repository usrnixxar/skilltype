import { useEffect, useMemo, useRef, useState } from 'react';
import { CHIMNEY, clouds, COLOURS, far, gate, ties, town, TRAIN, TRAIN_SCALE, train, WIDTH } from './art';
import { play } from './audio';
import type { Journey } from './game';
import type { Lang } from './words';

const PUFFS = 7, GATES = 3, html = (s: string) => ({ dangerouslySetInnerHTML: { __html: s } });

/** The train, the land and the gates. Without a journey the train simply runs. */
export function Scene({ lang, journey, moving = true }: { lang: Lang; journey?: Journey; moving?: boolean }) {
  const svg = useRef<SVGSVGElement>(null), [size, setSize] = useState({ w: 1280, h: 720 });
  const mirrored = lang === 'ur', c = COLOURS[lang], now = useRef({ journey, moving }); now.current = { journey, moving };
  const art = useMemo(() => ({ far: html(far(lang)), town: html(town(lang)), clouds: html(clouds()), ties: html(ties()), train: html(train(mirrored)), gate: html(gate()) }), [lang, mirrored]);
  useEffect(() => {
    const el = svg.current!.parentElement!, fit = () => {
      const s = Math.max(0.42, Math.min(el.clientHeight / 720, el.clientWidth / 620)) || 1;
      setSize({ w: Math.max(1, el.clientWidth) / s, h: Math.max(1, el.clientHeight) / s });
    };
    fit(); const r = new ResizeObserver(fit); r.observe(el); return () => r.disconnect();
  }, []);
  const { w, h } = size, rail = h - Math.min(160, h * 0.21), nose = Math.min(40 + TRAIN * TRAIN_SCALE, w * 0.56), stop = nose + 205;
  useEffect(() => {
    const root = svg.current!, one = (s: string) => root.querySelector<SVGGElement>(s)!, all = (s: string) => [...root.querySelectorAll<SVGElement>(s)];
    const layers: [SVGGElement, number, number][] = [[one('.far'), 0.12, WIDTH], [one('.town'), 0.38, WIDTH], [one('.clouds'), 0.05, WIDTH], [one('.ties'), 1, 52]];
    const body = one('.train'), puffs = all('.puff'), gates = all('.gate');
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
      if (j) gates.forEach((g, slot) => {
        // Three drawn gates are used again and again for the gates around the train.
        let n = -1; for (let k = Math.max(0, j.gates.length - GATES); k < j.gates.length; k++) if (k % GATES === slot) n = k;
        const real = j.gates[n]; g.style.display = real ? '' : 'none';
        if (real) { g.setAttribute('transform', `translate(${stop + real.at - j.travelled} 0)`); if (g.dataset.n !== String(n)) { g.dataset.n = String(n); g.classList.add('still'); } else g.classList.remove('still'); g.classList.toggle('open', real.open); }
      });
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
        {journey && Array.from({ length: GATES }, (_, i) => <g key={i} className="gate" style={{ display: 'none' }} {...art.gate} />)}
        <g transform={`translate(${nose - TRAIN * TRAIN_SCALE} 0) scale(${TRAIN_SCALE})`}>{Array.from({ length: PUFFS }, (_, i) => <circle key={i} className="puff" fill="#fff" />)}<g className="train" {...art.train} /></g>
      </g>
    </g>
  </svg>;
}
