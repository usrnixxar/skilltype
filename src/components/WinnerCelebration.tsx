import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { soundEngine } from '../audio/SoundEngine';
import { fetchWeeklyLeaderboard } from '../utils/leaderboardApi';

export interface LastWeekWinner { name: string; playerId: string; points: number; weekId: string }

const COLORS = ['#ffd166', '#ff8a2b', '#29d3ff', '#ff5d8f', '#7cf29a', '#ffffff'];
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Piece { x: number; y: number; vx: number; vy: number; size: number; color: string; spin: number; angle: number; life: number; max: number; kind: 'paper' | 'spark' }

/** Paper cannons from both lower corners, then fireworks and a light paper rain for a few seconds. */
export function Confetti() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext('2d');
    if (!el || !ctx || calm()) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    let width = 0, height = 0;
    const fit = () => { width = window.innerWidth; height = window.innerHeight; el.width = width * ratio; el.height = height * ratio; };
    fit();
    window.addEventListener('resize', fit);
    const small = Math.min(1, width / 1000), pieces: Piece[] = [];
    const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
    const paper = (x: number, y: number, vx: number, vy: number) => pieces.push({ x, y, vx, vy, size: 7 + Math.random() * 7, color: any(COLORS), spin: (Math.random() - 0.5) * 14, angle: Math.random() * 6, life: 0, max: 4.5 + Math.random() * 2, kind: 'paper' });
    const cannon = (side: 0 | 1) => {
      for (let i = 0; i < 25 + 75 * small; i++) {
        const angle = -Math.PI / 2 + (side ? -1 : 1) * (0.15 + Math.random() * 0.6), speed = height * (0.85 + Math.random() * 0.85);
        paper(side ? width + 5 : -5, height * 0.92, Math.cos(angle) * speed * (0.6 + 0.4 * small), Math.sin(angle) * speed);
      }
    };
    const firework = () => {
      const x = width * (Math.random() < 0.5 ? 0.06 + Math.random() * 0.24 : 0.7 + Math.random() * 0.24), y = height * (0.12 + Math.random() * 0.34), color = any(COLORS), speed = 130 + Math.random() * 130;
      for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2, v = speed * (i % 2 ? 1 : 0.62); pieces.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: 3, color: i % 5 ? color : '#fff', spin: 0, angle: 0, life: 0, max: 0.9 + Math.random() * 0.4, kind: 'spark' }); }
    };
    const shows: [number, () => void][] = [[0.15, () => cannon(0)], [0.3, () => cannon(1)], [0.9, firework], [1.3, firework], [1.9, () => { cannon(0); cannon(1); }], [2.4, firework], [2.9, firework], [3.5, firework], [4.2, firework]];
    let frame = 0, last = performance.now(), time = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000); last = now; time += dt;
      while (shows.length && time >= shows[0][0]) shows.shift()![1]();
      if (time > 1.2 && time < 6 && Math.random() < dt * 22 * small + dt * 8) paper(Math.random() * width, -12, (Math.random() - 0.5) * 60, 60 + Math.random() * 60);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i]; p.life += dt;
        if (p.life > p.max || p.y > height + 30) { pieces.splice(i, 1); continue; }
        const drag = p.kind === 'paper' ? 1 - 1.5 * dt : 1 - 2.2 * dt;
        p.vx *= drag; p.vy = p.vy * drag + (p.kind === 'paper' ? 330 : 120) * dt;
        p.x += p.vx * dt + (p.kind === 'paper' ? Math.sin(p.life * 4 + p.angle) * 26 * dt : 0); p.y += p.vy * dt; p.angle += p.spin * dt;
        ctx.globalAlpha = Math.min(1, (p.max - p.life) * (p.kind === 'paper' ? 1.4 : 2.4));
        if (p.kind === 'paper') {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle); ctx.scale(1, Math.cos(p.angle * 1.7)); ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66); ctx.restore();
        } else {
          ctx.strokeStyle = p.color; ctx.lineWidth = p.size; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      if (time < 6 || pieces.length) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', fit); };
  }, []);
  // On the body, because the card clips everything inside it.
  return createPortal(<canvas ref={canvas} className="winner-confetti" aria-hidden="true" />, document.body);
}

/** Counts up to the number once it is known. */
function useCount(target: number | null, startMs: number, lengthMs: number): number | null {
  const [value, setValue] = useState<number | null>(target === null ? null : 0);
  useEffect(() => {
    if (target === null) { setValue(null); return; }
    if (calm()) { setValue(target); return; }
    let frame = 0; const begin = performance.now() + startMs;
    const step = (now: number) => { const u = Math.min(1, Math.max(0, (now - begin) / lengthMs)); setValue(Math.round(target * (1 - Math.pow(1 - u, 3)))); if (u < 1) frame = requestAnimationFrame(step); };
    setValue(0); frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, startMs, lengthMs]);
  return value;
}

const Trophy = () => (
  <svg className="winner-trophy" viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <linearGradient id="wt-gold" x1="0" x2="1"><stop offset="0" stopColor="#ffe9a3" /><stop offset=".45" stopColor="#ffc83d" /><stop offset="1" stopColor="#e88a12" /></linearGradient>
      <linearGradient id="wt-base" x1="0" x2="1"><stop offset="0" stopColor="#33508f" /><stop offset="1" stopColor="#14264f" /></linearGradient>
      <clipPath id="wt-cup"><path d="M52 30H148C148 82 134 116 100 120C66 116 52 82 52 30Z" /></clipPath>
    </defs>
    <path d="M54 44H26C24 76 38 96 68 98M146 44H174C176 76 162 96 132 98" fill="none" stroke="#e88a12" strokeWidth="13" strokeLinecap="round" />
    <path d="M54 42H27C26 72 40 92 67 94M146 42H173C174 72 160 92 133 94" fill="none" stroke="#ffd566" strokeWidth="5" strokeLinecap="round" />
    <path d="M90 114H110L113 146H87Z" fill="#e88a12" /><path d="M70 144H130L136 160H64Z" fill="url(#wt-gold)" /><rect x="52" y="160" width="96" height="26" rx="6" fill="url(#wt-base)" />
    <path d="M52 30H148C148 82 134 116 100 120C66 116 52 82 52 30Z" fill="url(#wt-gold)" /><rect x="45" y="22" width="110" height="15" rx="7.5" fill="#ffe08a" />
    <path d="M100 44L107.600 60.500 125.700 62.700 112.300 75 115.900 92.900 100 84 84.100 92.900 87.700 75 74.300 62.700 92.400 60.500Z" fill="#fff6d6" />
    <g clipPath="url(#wt-cup)"><rect className="winner-shine" x="-60" y="10" width="26" height="130" fill="#fff" opacity=".65" transform="skewX(-18)" /></g>
  </svg>
);

/** Last week's champion: name, total score and best accuracy, with a short celebration. */
export function WinnerCelebration({ winner, isMe }: { winner: LastWeekWinner; isMe: boolean }) {
  const [accuracy, setAccuracy] = useState<number | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    let stopped = false;
    soundEngine.playChampion();
    fetchWeeklyLeaderboard(winner.playerId, 'weekly', winner.weekId)
      .then(board => {
        const row = [board.playerRank, ...board.entries].find(entry => entry && entry.playerId === winner.playerId), best = Number(row?.bestAccuracy);
        if (!stopped) { if (row && Number.isFinite(best)) setAccuracy(Math.round(best)); else setFailed(true); }
      })
      .catch(() => { if (!stopped) setFailed(true); });
    return () => { stopped = true; };
  }, [winner.playerId, winner.weekId]);
  const points = useCount(winner.points, 650, 1500), percent = useCount(accuracy, 650, 1200);
  return <>
    <div className="winner-card">
      <div className="winner-rays" aria-hidden="true" />
      <div className="winner-trophy-wrap"><Trophy /></div>
      <p className="winner-kicker">{isMe ? 'You won last week!' : 'Congratulations!'}</p>
      <strong className="winner-name">{winner.name}</strong>
      <dl className="winner-stats">
        <div><dt>Total score</dt><dd aria-label={winner.points.toLocaleString('en-IN')}>{(points ?? 0).toLocaleString('en-IN')}</dd></div>
        {!failed && <div><dt>Best accuracy</dt><dd aria-label={accuracy === null ? 'Loading' : `${accuracy}%`}>{percent === null ? '…' : `${percent}%`}</dd></div>}
      </dl>
    </div>
    <Confetti />
  </>;
}
