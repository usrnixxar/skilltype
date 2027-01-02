import { useCallback, useEffect, useState } from 'react';
import { Check, EyeOff, Trash2, X } from 'lucide-react';
import { Spinner } from '../components/Loading';
import { wavePrizeRequest } from '../utils/wavePrize';

interface Winner { id: string; player_name: string; player_kind: string; email: string | null; waves: number; score: number; saved_score: number | null; wpm: number; accuracy: number; seconds: number; difficulty: string; status: 'pending' | 'approved' | 'ended' | 'rejected'; claimed_at: string }
const STATUS = { pending: 'Waiting for approval', approved: 'Approved, poster is shown to everyone', ended: 'Approved, poster is off', rejected: 'Rejected' };
const time = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/** Players who cleared 20 waves and claimed the headphone. */
export function WaveWinners({ token }: { token: string }) {
  const [winners, setWinners] = useState<Winner[] | null>(null), [busy, setBusy] = useState(''), [error, setError] = useState('');
  const load = useCallback(async () => { try { setWinners((await wavePrizeRequest(token, 'list')).winners); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load the winners.'); } }, [token]);
  useEffect(() => { void load(); }, [load]);
  const run = async (w: Winner, action: 'decide' | 'remove', status?: Winner['status']) => {
    if (action === 'remove' && !window.confirm(`Remove the claim of ${w.player_name}? This cannot be undone.`)) return;
    setBusy(w.id); setError('');
    try { await wavePrizeRequest(token, action, { id: w.id, status }); await load(); } catch (e) { setError(e instanceof Error ? e.message : 'Could not save.'); } finally { setBusy(''); }
  };
  return <section className="admin-surface"><div className="admin-section-heading"><div><h2>20 waves winners <span className="admin-count">{winners?.filter(w => w.status === 'pending').length ?? 0} waiting</span></h2><p>Check the game, then approve. After approval the poster is shown to everyone in the Events popup.</p></div><button className="admin-button" onClick={() => void load()}>Refresh</button></div>
    {error && <p role="alert" className="admin-error-text">{error}</p>}
    {!winners ? !error && <p role="status"><Spinner />Loading winners…</p> : winners.length === 0 ? <div className="admin-empty">Nobody has claimed the headphone yet.</div> : <div className="admin-winners">{winners.map(w => <article key={w.id} className={`is-${w.status}`}>
      <img src="/wave15-headset.png" alt="" /><div><h3>{w.player_name}</h3><p className="admin-winner-status">{STATUS[w.status]}</p>
        <dl><div><dt>Waves</dt><dd>{w.waves}</dd></div><div><dt>Score at wave {w.waves}</dt><dd>{Number(w.score).toLocaleString('en-IN')}</dd></div><div><dt>Final saved score</dt><dd>{w.saved_score === null ? 'Not saved' : Number(w.saved_score).toLocaleString('en-IN')}</dd></div><div><dt>Speed</dt><dd>{Number(w.wpm)} WPM</dd></div><div><dt>Accuracy</dt><dd>{Number(w.accuracy)}%</dd></div><div><dt>Playing time</dt><dd>{Math.floor(w.seconds / 60)} min {w.seconds % 60} s</dd></div><div><dt>Difficulty</dt><dd>{w.difficulty || '-'}</dd></div><div><dt>Account</dt><dd>{w.player_kind}{w.email && `, ${w.email}`}</dd></div><div><dt>Claimed</dt><dd>{time.format(new Date(w.claimed_at))}</dd></div></dl>
        <div className="admin-actions">
          {w.status !== 'approved' && <button className="admin-primary" disabled={!!busy} onClick={() => void run(w, 'decide', 'approved')}><Check size={16} /> {w.status === 'ended' ? 'Show poster again' : 'Approve and show poster'}</button>}
          {w.status === 'approved' && <button className="admin-button" disabled={!!busy} onClick={() => void run(w, 'decide', 'ended')}><EyeOff size={16} /> Stop showing poster</button>}
          {w.status === 'pending' && <button className="admin-button" disabled={!!busy} onClick={() => void run(w, 'decide', 'rejected')}><X size={16} /> Reject</button>}
          <button className="admin-danger" disabled={!!busy} onClick={() => void run(w, 'remove')}><Trash2 size={16} /> Remove</button></div></div></article>)}</div>}
  </section>;
}
