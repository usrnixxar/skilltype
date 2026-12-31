import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseClient } from '../../utils/supabaseClient';

// One small interface over the live connection. "local" joins tabs of the same browser and is used for testing.
export interface Presence { id: string; [k: string]: unknown }
export interface Link { send(event: string, data: unknown): void; track(p: Presence): void; close(): void }
export interface LinkHandlers { on(event: string, data: any): void; people?(list: Presence[]): void; ready?(): void; lost?(): void }

const LOCAL = import.meta.env.VITE_NET === 'local';

export function openLink(name: string, id: string, h: LinkHandlers): Link { return LOCAL ? localLink(name, id, h) : liveLink(name, id, h); }

function liveLink(name: string, id: string, h: LinkHandlers): Link {
  let ch: RealtimeChannel | null = null, up = false, closed = false, mine: Presence | null = null;
  const sb = getSupabaseClient();
  if (!sb) window.setTimeout(() => h.lost?.(), 0);
  else {
    ch = sb.channel('tf:' + name, { config: { broadcast: { self: false }, presence: { key: id } } });
    ch.on('broadcast', { event: '*' }, m => h.on(m.event, m.payload));
    if (h.people) ch.on('presence', { event: 'sync' }, () => h.people!(Object.values(ch!.presenceState()).map(l => l[l.length - 1] as unknown as Presence)));
    ch.subscribe(st => {
      if (closed) return;
      if (st === 'SUBSCRIBED') { up = true; if (mine) void ch!.track(mine); h.ready?.(); }
      else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { up = false; h.lost?.(); }
    });
  }
  return {
    send(event, data) { if (up) void ch!.send({ type: 'broadcast', event, payload: data }); },
    track(p) { mine = p; if (up) void ch!.track(p); },
    close() { closed = true; if (ch && sb) void sb.removeChannel(ch); },
  };
}

function localLink(name: string, id: string, h: LinkHandlers): Link {
  const bc = new BroadcastChannel('tf:' + name), seen = new Map<string, { p: Presence; at: number }>();
  let mine: Presence | null = null;
  const share = () => h.people?.([...seen.values()].map(s => s.p));
  const beat = () => { if (mine) bc.postMessage({ e: '@p', d: mine }); let gone = false; for (const [k, s] of seen) if (k !== id && Date.now() - s.at > 2500) { seen.delete(k); gone = true; } if (gone) share(); };
  bc.onmessage = m => {
    const { e, d } = m.data;
    if (e === '@p') { const old = seen.get(d.id); seen.set(d.id, { p: d, at: Date.now() }); if (JSON.stringify(old?.p) !== JSON.stringify(d)) share(); }
    else if (e === '@x') { if (seen.delete(d)) share(); }
    else h.on(e, d);
  };
  const t = window.setInterval(beat, 700);
  window.setTimeout(() => h.ready?.(), 20);
  return {
    send(e, d) { bc.postMessage({ e, d }); },
    track(p) { mine = p; seen.set(id, { p, at: Infinity }); beat(); share(); },
    close() { window.clearInterval(t); bc.postMessage({ e: '@x', d: id }); bc.close(); },
  };
}
