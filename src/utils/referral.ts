import { PlayerProfile } from './playerProfile';

export function referralUrl(player: PlayerProfile): string {
  const invite = new URL('/', window.location.origin);
  invite.searchParams.set('ref', player.id);
  return invite.href;
}
