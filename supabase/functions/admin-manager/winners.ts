import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.117.2';

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
type Reply = (body: unknown, status?: number) => Response;

// Called only after admin_manage('auth') verifies the server-side admin session.
export async function manageWinners(client: SupabaseClient, body: Record<string, any>, reply: Reply): Promise<Response> {
  if (body.action === 'winners') {
    const { data, error } = await client.from('winner_announcements').select('*')
      .order('sort_order').order('created_at').order('id').limit(100);
    if (error) return reply({ error: 'Could not load winners. Please retry.' }, 503);
    return reply({ success: true, winners: data });
  }
  if (typeof body.id !== 'string' || !uuid.test(body.id)) return reply({ error: 'Invalid winner' }, 400);
  const { data: previous, error: readError } = await client.from('winner_announcements').select('*').eq('id', body.id).maybeSingle();
  if (readError) return reply({ error: 'Could not load winner. Please retry.' }, 503);
  if (body.action === 'delete-winner' && !previous) return reply({ success: true, deleted: true });
  if (previous && body.action === 'save-winner' && !body.expectedUpdatedAt) {
    // An upload retried after a lost response must not create a duplicate.
    return reply({ success: true, winner: previous });
  }
  if (previous && body.expectedUpdatedAt !== previous.updated_at) return reply({ error: 'This winner changed. Refresh the list before saving.' }, 409);
  if (!previous && body.expectedUpdatedAt) return reply({ error: 'Winner no longer exists. Refresh the list.' }, 404);
  if (body.action === 'delete-winner') {
    // Hide first; if storage removal fails, retain the hidden record so Delete can be retried.
    const { error: hideError } = await client.from('winner_announcements').update({ enabled: false }).eq('id', body.id);
    if (hideError) return reply({ error: 'Could not hide winner. Please retry.' }, 503);
    const { error: storageError } = await client.storage.from('gift-images').remove([previous.image_path]);
    if (storageError) return reply({ error: 'Winner hidden. Please retry Delete to remove the image.' }, 503);
    const { error } = await client.from('winner_announcements').delete().eq('id', body.id);
    if (error) return reply({ error: 'Image removed. Retry Delete to remove the entry.' }, 503);
    return reply({ success: true, deleted: true });
  }

  const name = typeof body.name === 'string' ? body.name.replace(/<[^>]*>?/gm, '').replace(/[\x00-\x1f\x7f]/g, '').trim() : '';
  if (!name || name.length > 80 || typeof body.enabled !== 'boolean' || !Number.isInteger(body.sortOrder) || Math.abs(body.sortOrder) > 10000) {
    return reply({ error: 'Enter a winner name (1–80 characters) and valid display order.' }, 400);
  }
  if (!previous) {
    const { count, error } = await client.from('winner_announcements').select('id', { count: 'exact', head: true });
    if (error) return reply({ error: 'Could not check winner library.' }, 503);
    if ((count || 0) >= 100) return reply({ error: 'Remove older winners before adding more (maximum 100).' }, 400);
  }
  let imagePath: string | undefined = previous?.image_path;
  let newPath: string | undefined;
  if (body.image !== undefined) {
    if (typeof body.image !== 'string' || body.image.length > 2800000) return reply({ error: 'Image must be under 2 MB.' }, 400);
    let bytes: Uint8Array;
    try { bytes = Uint8Array.from(atob(body.image), c => c.charCodeAt(0)); }
    catch { return reply({ error: 'Invalid image.' }, 400); }
    const png = bytes.length > 8 && bytes.slice(0,8).every((b,i) => b === [137,80,78,71,13,10,26,10][i]);
    const jpg = bytes.length > 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    const webp = bytes.length > 12 && String.fromCharCode(...bytes.slice(0,4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8,12)) === 'WEBP';
    if (bytes.length < 12 || bytes.length > 2097152 || (!png && !jpg && !webp)) return reply({ error: 'Choose a JPG, PNG or WebP image under 2 MB.' }, 400);
    newPath = `winners/${crypto.randomUUID()}.${png ? 'png' : jpg ? 'jpg' : 'webp'}`;
    const { error } = await client.storage.from('gift-images').upload(newPath, bytes, { contentType: png ? 'image/png' : jpg ? 'image/jpeg' : 'image/webp', upsert: false, cacheControl: '3600' });
    if (error) return reply({ error: 'Image upload failed. Please retry.' }, 503);
    imagePath = newPath;
  }
  if (!imagePath) return reply({ error: 'Choose a winner image.' }, 400);
  const record = { id: body.id, name, image_path: imagePath, enabled: body.enabled, sort_order: body.sortOrder, updated_at: new Date().toISOString() };
  const query = previous
    ? client.from('winner_announcements').update(record).eq('id', body.id).eq('updated_at', body.expectedUpdatedAt)
    : client.from('winner_announcements').insert(record);
  const { data: winner, error } = await query.select('*').maybeSingle();
  if (error || !winner) {
    if (newPath) await client.storage.from('gift-images').remove([newPath]);
    if (!previous && error?.code === '23505') {
      const { data: retried } = await client.from('winner_announcements').select('*').eq('id', body.id).maybeSingle();
      if (retried) return reply({ success: true, winner: retried });
    }
    return reply({ error: 'Could not save winner. Refresh the list and retry.' }, 409);
  }
  if (newPath && previous?.image_path) await client.storage.from('gift-images').remove([previous.image_path]);
  return reply({ success: true, winner });
}
