import { useEffect, useRef } from 'react';
import { Trophy } from 'lucide-react';

/** After the free waves of Cosmic Keys. */
export function DemoOver({ onLogin, onClose }: { onLogin: () => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { const el = dialog.current; if (el && !el.open) el.showModal(); }, []);
  return (
    <dialog ref={dialog} className="session-ended demo-over" aria-labelledby="demo-over-title" onCancel={event => { event.preventDefault(); onClose(); }} onKeyDown={event => event.stopPropagation()}>
      <Trophy size={40} aria-hidden="true" />
      <h2 id="demo-over-title">You cleared the free demo!</h2>
      <p>Log in free to play every wave, save your score and join the weekly leaderboard.</p>
      <button type="button" autoFocus onClick={onLogin}>Log in and keep playing</button>
      <button type="button" className="quiet" onClick={onClose}>Back to menu</button>
    </dialog>
  );
}
