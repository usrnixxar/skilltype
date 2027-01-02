import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import { WavePrize, wavePrizeRequest, WaveWinner } from '../utils/wavePrize';
import { Spinner } from './Loading';
import { Confetti } from './WinnerCelebration';
import { TARGET_WAVES } from './WaveTarget';

/** Opened from the glowing headphone: the prize with a golden Claim button, then a congratulation with the player's name. */
export function WavePrizePopup({ prize, name, sessionToken, onClaimed, onClose }: { prize: WavePrize; name: string; sessionToken: string; onClaimed: () => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false), [claimed, setClaimed] = useState(false), [error, setError] = useState('');
  const main = useRef<HTMLButtonElement>(null);
  useEffect(() => { soundEngine.playChampion(); }, [claimed]);
  useEffect(() => { if (!busy) main.current?.focus(); }, [busy, claimed]);
  const claim = async () => {
    if (busy) return;
    setBusy(true); setError('');
    try { await wavePrizeRequest(sessionToken, 'claim', prize); setClaimed(true); onClaimed(); }
    catch (e) { setError(`Your claim was not sent. ${e instanceof Error ? e.message : 'Please retry.'}`); }
    finally { setBusy(false); }
  };
  return (
    <div className={`wave-prize${claimed ? ' is-claimed' : ''}`} role="dialog" aria-modal="true" aria-labelledby="wave-prize-title" onKeyDown={event => {
      event.stopPropagation();
      if (event.key === 'Escape' && !busy) onClose();
      if (event.key === 'Tab') {
        const all = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')], at = all.indexOf(document.activeElement as HTMLElement);
        event.preventDefault(); all[(at + (event.shiftKey ? all.length - 1 : 1)) % all.length]?.focus();
      }
    }}>
      {claimed ? <div className="wave-congrats">
        <p>Congratulations</p>
        <h2 id="wave-prize-title">{name}</h2>
        <p className="wave-congrats-line">You cleared {TARGET_WAVES} waves and claimed the headphone!</p>
        <p className="wave-congrats-note">Skillence Academy will check your game. From your next game, your poster is in Events.</p>
        <button ref={main} type="button" className="wave-gold" onClick={onClose}>Continue</button>
      </div> : <div className="wave-prize-card">
        <div className="winner-rays" aria-hidden="true" />
        <button type="button" className="events-close" onClick={onClose} disabled={busy} aria-label="Close. You can claim later."><X size={22} /></button>
        <p className="wave-prize-kicker">{TARGET_WAVES} waves cleared!</p>
        <img src="/wave15-headset.png" alt="Gaming headphone" draggable={false} />
        <h2 id="wave-prize-title">You reached the headphone</h2>
        {error && <p className="wave-prize-error" role="alert">{error}</p>}
        <button ref={main} type="button" className="wave-gold" onClick={() => void claim()} disabled={busy}>{busy ? <><Spinner />Sending…</> : 'Claim'}</button>
      </div>}
      <Confetti key={claimed ? 'claimed' : 'open'} />
    </div>
  );
}

/** The poster of a winner in the Events popup. */
export function WavePoster({ winner, active }: { winner: WaveWinner; active: boolean }) {
  useEffect(() => { if (active) soundEngine.playChampion(); }, [active]);
  return <>
    <div className="winner-card wave-poster">
      <div className="winner-rays" aria-hidden="true" />
      <div className="winner-trophy-wrap"><img src="/wave15-headset.png" alt="Gaming headphone" draggable={false} /></div>
      <p className="winner-kicker">Congratulations!</p>
      <strong className="winner-name">{winner.name}</strong>
      <p className="wave-poster-line">{winner.waves} waves cleared</p>
      {winner.pending && <p className="wave-poster-note">Waiting for approval. Only you can see this.</p>}
    </div>
    {active && <Confetti />}
  </>;
}
