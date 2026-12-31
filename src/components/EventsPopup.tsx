import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useCompetition } from '../context/CompetitionContext';
import { EventShape, fetchGiftSlides, giftImageUrl } from '../utils/adminApi';

interface EventCard {
  id: string;
  title: string;
  image?: string;
  winner?: string;
  shape?: EventShape;
}

const COMING_SOON: EventCard = { id: 'coming-soon', title: 'New events', image: '/events-coming-soon.png' };
const LOAD_TIMEOUT_MS = 4000;

/** Event images as a pile of cards in the shape chosen by the admin, newest on top. Closing one reveals the next. */
export function EventsPopup({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { winner } = useCompetition();
  const [events, setEvents] = useState<EventCard[] | null>(null);
  const [closed, setClosed] = useState(0);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    let stopped = false;
    setClosed(0);
    setEvents(null);
    const timeout = new Promise<never>((_, reject) => { window.setTimeout(() => reject(new Error('Timed out')), LOAD_TIMEOUT_MS); });
    Promise.race([fetchGiftSlides('event'), timeout])
      .then(rows => rows.map(row => ({ id: row.id, title: row.title, image: giftImageUrl(row.image_path), shape: row.shape })).reverse())
      .catch(() => [] as EventCard[])
      .then(cards => { if (!stopped) setEvents(cards.length ? cards : [COMING_SOON]); });
    return () => { stopped = true; };
  }, [open]);

  useEffect(() => { closeButton.current?.focus(); }, [events, closed]);

  if (!open || !events) return null;
  const pile = winner ? [...events, { id: 'winner', title: 'Last week winner', winner: winner.name }] : events;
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
                : <div className="events-winner"><span aria-hidden="true">🏆</span><strong>{card.winner}</strong></div>}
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
