import { createClient } from 'npm:@supabase/supabase-js@2.117.2';

// The headphone for 20 waves: the claim of a player, and the list and decisions of the admin.
// public.wave_prize checks the session, and for the admin actions the admin, on every call.
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
const ACTIONS = ['claim', 'mine', 'list', 'decide', 'remove'];
const hash = async (value: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), b => b.toString(16).padStart(2, '0')).join('');

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  try {
    const raw = await req.text();
    if (raw.length > 4096) return reply({ error: 'Request too large' }, 413);
    const { action, sessionToken, ...payload } = JSON.parse(raw);
    if (typeof sessionToken !== 'string' || !/^[a-f0-9]{64}$/.test(sessionToken)) return reply({ error: 'Please log in again' }, 401);
    if (!ACTIONS.includes(action)) return reply({ error: 'Unknown action' }, 400);
    const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const { data, error } = await client.rpc('wave_prize', { p_hash: await hash(sessionToken), p_action: action, p_payload: payload });
    if (error) {
      if (error.code === '28000') return reply({ error: 'Please log in again' }, 401);
      if (error.code === '42501') return reply({ error: 'Admin access required' }, 403);
      if (error.code === '22023') return reply({ error: error.message }, 400);
      console.error('wave_prize failed', action, error.code);
      return reply({ error: 'Could not complete this. Please retry.' }, 503);
    }
    return reply({ success: true, ...data });
  } catch {
    return reply({ error: 'Invalid request' }, 400);
  }
});
