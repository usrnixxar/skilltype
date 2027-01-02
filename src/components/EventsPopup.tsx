import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useCompetition } from '../context/CompetitionContext';
import { LoadingScreen, PAGE_CHANGE_MS } from './Loading';
import { LastWeekWinner, WinnerCelebration } from './WinnerCelebration';
import { WavePoster } from './WavePrizePopup';
import { fetchWaveWinners, WaveWinner } from '../utils/wavePrize';
import { EventShape, fetchGiftSlides, giftImageUrl } from '../utils/adminApi';

interface EventCard {
  id: string;
  title: string;
  image?: string;
  winner?: LastWeekWinner;
  wave?: WaveWinner;
  shape?: EventShape;
}

const COMING_SOON: EventCard = { id: 'coming-soon', title: 'New events', image: '/events-coming-soon.png' };
const LOAD_TIMEOUT_MS = 4000;

/** Last week's winner first, then the winners of the headphone, then event images in the shape chosen by the admin, newest on top. Closing one reveals the next. */
export function EventsPopup({ open, playerId, sessionToken, onClose }: { open: boolean; playerId?: string; sessionToken?: string; onClose: () => void }) {
  const { winner, loading } = useCompetition();
  const [champion, setChampion] = useState<LastWeekWinner | null>(null);
  const [ready, setReady] = useState(false);
  const [waited, setWaited] = useState(false);
  const [events, setEvents] = useState<EventCard[] | null>(null);
  const [closed, setClosed] = useState(0);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    let stopped = false;
    setClosed(0);
    setEvents(null);
    setReady(false);
    setWaited(false);
    const shortest = window.setTimeout(() => setWaited(true), PAGE_CHANGE_MS);
    // A slow connection shows the events without the winner instead of showing nothing.
    const latest = window.setTimeout(() => setReady(true), LOAD_TIMEOUT_MS);
    const timeout = new Promise<never>((_, reject) => { window.setTimeout(() => reject(new Error('Timed out')), LOAD_TIMEOUT_MS); });
    const waves = Promise.race([fetchWaveWinners(sessionToken), timeout]).catch(() => [] as WaveWinner[])
      .then(rows => rows.map((wave): EventCard => ({ id: wave.id, title: '20 waves winner', wave, shape: 'portrait' })));
    const slides = Promise.race([fetchGiftSlides('event'), timeout])
      .then(rows => rows.map(row => ({ id: row.id, title: row.title, image: giftImageUrl(row.image_path), shape: row.shape })).reverse())
      .catch(() => [] as EventCard[]);
    Promise.all([waves, slides]).then(parts => parts.flat())
      .then(cards => { if (!stopped) setEvents(cards.length ? cards : [COMING_SOON]); });
    return () => { stopped = true; window.clearTimeout(latest); window.clearTimeout(shortest); };
  }, [open]);

  // The pile is fixed once it is on screen, so a late answer cannot move the cards.
  useEffect(() => {
    if (!open || ready || loading) return;
    setChampion(winner); setReady(true);
  }, [open, ready, loading, winner]);

  useEffect(() => { closeButton.current?.focus(); }, [events, ready, waited, closed]);

  if (!open) return null;
  if (!events || !ready || !waited) return <LoadingScreen label="Loading events…" show="page" />;
  const pile: EventCard[] = champion ? [{ id: 'winner', title: 'Last week winner', winner: champion, shape: 'portrait' }, ...events] : events;
  const remaining = pile.slice(closed);
  const closeTop = () => { if (remaining.length > 1) setClosed(count => count + 1); else onClose(); };

  return (
    <div className="events-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) closeTop(); }}>
      <div
        className="events-pile" role="dialog" aria-modal="true" aria-label={`Events, ${remaining.length} left`}
        onKeyDown={event => {
          event.stopPropagation();
          if (event.key === 'Escape') closeTop();
          if (event.key === 'Tab') event.preventDefault(); // The close button is the only control.
        }}
      >
        {remaining.slice(0, 3).map((card, depth) => (
          <article key={card.id} className={`events-popup is-${card.shape ?? 'square'}`} aria-hidden={depth > 0 || undefined}
            style={{ zIndex: 3 - depth, transform: `translateY(${depth * 13}px) scale(${1 - depth * 0.05})` }}>
            <div className="events-stage">
              {card.image
                ? <img src={card.image} alt={card.title} className={card === COMING_SOON ? 'is-cover' : undefined} draggable={false} />
                : card.wave ? <WavePoster winner={card.wave} active={depth === 0} />
                : card.winner && <WinnerCelebration winner={card.winner} isMe={card.winner.playerId === playerId} />}
            </div>
            <div className="events-caption">
              <strong>{card.title}</strong>
              {pile.length > 1 && <span>{closed + depth + 1}/{pile.length}</span>}
            </div>
            {depth === 0 && <button ref={closeButton} type="button" className="events-close" onClick={closeTop}
              aria-label={remaining.length > 1 ? 'Close and show the next event' : 'Close events'}><X size={22} /></button>}
          </article>
        ))}
      </div>
    </div>
  );
}
