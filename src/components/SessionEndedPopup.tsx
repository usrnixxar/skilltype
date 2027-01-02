import { useEffect, useRef } from 'react';
import { ShieldAlert } from 'lucide-react';
import type { SessionEnd } from '../utils/sessionEnd';

const TEXT: Record<SessionEnd, { title: string; message: string; code: string }> = {
  replaced: { title: 'Session terminated', message: 'New login detected on another device.', code: 'ERR 401: SESSION_REPLACED' },
  expired: { title: 'Session expired', message: 'Please log in again.', code: 'ERR 401: SESSION_EXPIRED' },
};

/** Tells a player why they are back at the login page. */
export function SessionEndedPopup({ reason, onClose }: { reason: SessionEnd; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // A modal dialog stays above the login screen, whatever that screen's z-index is.
  useEffect(() => { const el = dialog.current; if (el && !el.open) el.showModal(); }, []);
  const text = TEXT[reason];
  return (
    <dialog ref={dialog} className="session-ended" role="alertdialog" aria-labelledby="session-ended-title" aria-describedby="session-ended-text"
      onClose={onClose} onKeyDown={event => event.stopPropagation()}>
      <ShieldAlert size={40} aria-hidden="true" />
      <h2 id="session-ended-title">{text.title}</h2>
      <p id="session-ended-text">{text.message}</p>
      <code>{text.code}</code>
      <button type="button" autoFocus onClick={() => dialog.current?.close()}>OK</button>
    </dialog>
  );
}
