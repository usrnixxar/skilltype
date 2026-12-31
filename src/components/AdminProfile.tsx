import { useRef } from 'react';
import { X } from 'lucide-react';

/** Admin photo that opens a full preview. "card" sits in the phone leaderboard, "plain" beside the desktop game. */
export function AdminProfile({ variant }: { variant: 'card' | 'plain' }) {
  const preview = useRef<HTMLDialogElement>(null);
  const card = variant === 'card';
  return <>
    <button type="button" className={card ? 'admin-profile-card' : 'showcase-admin'} onClick={() => preview.current?.showModal()}
      aria-label="Open admin profile image" aria-haspopup="dialog">
      <img src="/admin-profile.png" alt="Skillence Academy Admin" className="admin-profile-avatar" draggable={false} />
      <span className={card ? 'admin-profile-meta' : 'showcase-admin-meta'}>
        <strong className={card ? 'admin-name' : undefined}>👑 Admin</strong>
        <span className="admin-profile-subline">Skillence Academy Admin</span>
      </span>
    </button>
    <dialog ref={preview} className="admin-image-modal" aria-label="Admin profile image preview"
      onClick={event => { if (event.target === event.currentTarget) preview.current?.close(); }}>
      <button type="button" className="admin-image-modal-close" autoFocus onClick={() => preview.current?.close()} aria-label="Close image preview">
        <X size={24} />
      </button>
      <img src="/admin-profile.png" alt="Skillence Academy Admin full preview" className="admin-image-modal-preview" draggable={false} />
    </dialog>
  </>;
}
