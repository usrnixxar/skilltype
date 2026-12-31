import { useEffect, useRef, useState } from 'react';
import type { Look } from '../art/fighter';
import type { GhostView } from '../art/stage';
import { play } from '../audio';
import { Logo, useStage } from '../ui';

/** Ghosts close in, the fighter slides into place and every letter of the title is a shot. */
export function Intro({ look, onDone }: { look: Look; onDone(): void }) {
  const canvas = useRef<HTMLCanvasElement>(null), [shown, setShown] = useState(0), [slam, setSlam] = useState(false);
  const t = useRef(0), fired = useRef(0), boom = useRef(false), done = useRef(false);
  const finish = () => { if (!done.current) { done.current = true; onDone(); } };
  const skip = useRef(finish); skip.current = finish;
  useEffect(() => { const k = () => skip.current(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  useStage(canvas, 'night', s => {
    s.actor(look, 'left', 0.86).dx = -700;
    s.ghosts = [0, 1, 2, 3].map(i => ({ id: i, kind: i % 3, x: 0, y: 0, size: 42 + (i % 2) * 14, hurt: 0 } as GhostView));
  }, (s, dt) => {
    t.current += dt;
    const now = t.current, a = s.actors[0], ease = (u: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
    a.dx = -700 * (1 - ease((now - 0.7) / 0.6));
    s.ghosts.forEach((g, i) => { g.x = s.W * (1.15 - 0.42 * ease((now - 0.1 - i * 0.12) / 1.6)) + (i % 2) * 150 + Math.sin(now * 2 + i) * 8; g.y = s.ground - 90 - i * Math.min(92, s.H * 0.13) + Math.sin(now * 3 + i) * 10; });
    const due = Math.min(13, Math.floor((now - 1.55) / 0.115) + 1);
    while (fired.current < due) {
      const g = s.ghosts[fired.current % Math.max(1, s.ghosts.length)];
      fired.current++; setShown(fired.current); play.shot(); s.jolt(0.3);
      a.power = fired.current / 13;
      if (g) s.fire(a, () => g, () => { g.hurt = 1; }, fired.current % 4 === 0);
    }
    if (now > 3.25 && !boom.current) { boom.current = true; s.ghosts.forEach(g => s.pop(g.x, g.y, g.kind)); s.ghosts = []; s.jolt(1); s.hold(0.12); play.pop(); setSlam(true); }
    if (now > 4.9) finish();
  });
  return <div className="intro" onPointerDown={finish}>
    <canvas ref={canvas} className="stage" /><div className="shade" />
    <div className={slam ? 'title slam' : 'title'}><Logo shown={shown} /></div>
    {slam && <div className="flash" />}
    <button type="button" className="skip" onClick={finish}>Skip intro</button>
  </div>;
}
