import { getSupabaseClient } from './supabaseClient';

/** The game in which the player cleared 20 waves. It is kept in the browser until the headphone is claimed. */
export interface WavePrize { gameSessionId: string; wave: number; score: number; wpm: number; accuracy: number; seconds: number; difficulty: string }
export interface WaveWinner { id: string; name: string; waves: number; /** Waits for the admin: only the winner sees this poster. */ pending?: boolean }

const key = (playerId: string) => `skilltype_wave_prize:${playerId}`;
export function loadWavePrize(playerId?: string): WavePrize | null {
  if (!playerId) return null;
  try { const p = JSON.parse(localStorage.getItem(key(playerId)) || 'null'); return typeof p?.gameSessionId === 'string' ? p : null; } catch { return null; }
}
export function keepWavePrize(playerId: string, prize: WavePrize | null): void {
  try { if (prize) localStorage.setItem(key(playerId), JSON.stringify(prize)); else localStorage.removeItem(key(playerId)); } catch { /* storage is blocked: this visit only */ }
}

export async function wavePrizeRequest(sessionToken: string, action: 'claim' | 'mine' | 'list' | 'decide' | 'remove', payload: object = {}) {
  const client = getSupabaseClient();
  if (!client) throw new Error('No connection. Please retry.');
  const { data, error } = await client.functions.invoke('wave-prize', { body: { ...payload, action, sessionToken } });
  if (error || !data?.success) {
    let message = data?.error;
    if (error?.context instanceof Response) message = (await error.context.json().catch(() => ({}))).error || message;
    throw new Error(message || 'No connection. Please retry.');
  }
  return data;
}
/** Posters for the Events popup: the player's own claim first, then the newest approved winners. */
export async function fetchWaveWinners(sessionToken?: string): Promise<WaveWinner[]> {
  const client = getSupabaseClient();
  if (!client) return [];
  const mine: Promise<WaveWinner[]> = sessionToken ? wavePrizeRequest(sessionToken, 'mine').then(d => (d.claim ? [{ ...d.claim, pending: true }] : [])).catch(() => []) : Promise.resolve([]);
  const shown = client.from('wave_winners').select('id,player_name,waves').eq('status', 'approved').order('decided_at', { ascending: false }).limit(3)
    .then(({ data }) => (Array.isArray(data) ? data : []).map(w => ({ id: w.id as string, name: w.player_name as string, waves: w.waves as number })), () => [] as WaveWinner[]);
  return (await Promise.all([mine, shown])).flat();
}
