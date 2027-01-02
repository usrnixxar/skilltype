import { getSupabaseClient } from './supabaseClient';
import { PlayerProfile, clearActivePlayer, loadActivePlayer, saveActivePlayer } from './playerProfile';

const DEVICE_KEY = 'skilltype_device_id';

function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_KEY);
    if (existing && /^[a-f0-9-]{20,80}$/.test(existing)) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export class SessionConflictError extends Error {
  code = 'ACTIVE_ON_OTHER_DEVICE';
  constructor(message = 'This account is already logged in on another device.') {
    super(message);
    this.name = 'SessionConflictError';
  }
}

async function sessionRequest(body: Record<string, unknown>) {
  const client = getSupabaseClient();
  if (!client) throw new Error('Login service is not configured. Please contact your teacher.');

  const { data, error } = await client.functions.invoke('player-session', { body });

  if (error || !data?.success) {
    let payload: any = data || null;

    if (error?.context instanceof Response) {
      payload = await error.context.json().catch(() => payload || {});
    }

    if (payload?.code === 'ACTIVE_ON_OTHER_DEVICE') {
      throw new SessionConflictError(payload?.error);
    }

    throw new Error(payload?.error || 'Unable to connect. Please retry.');
  }

  return data;
}

export async function signInWithGoogle(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Google login is not configured.');
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + window.location.pathname },
  });
  if (error) throw error;
}

export interface GoogleLoginResult {
  profile: PlayerProfile;
  /** First Google login: the player must choose a name before playing. */
  needsName: boolean;
}

/** `replaceOther` is asked when the account is active on another device; true logs that device out. */
export async function completeGoogleLogin(replaceOther: () => boolean): Promise<GoogleLoginResult | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data: { session }, error } = await client.auth.getSession();
  if (error) throw error;
  if (!session) return null;
  try {
    const login = (forceLogoutOther: boolean) =>
      sessionRequest({ action: 'google-login', accessToken: session.access_token, deviceId: getOrCreateDeviceId(), forceLogoutOther });
    // Asked here, while the Google sign-in is still usable, so the player does not have to sign in twice.
    const data = await login(false).catch(error => {
      if (error instanceof SessionConflictError && replaceOther()) return login(true);
      throw error;
    });
    // Not saved until the name is chosen, so a page reload cannot skip that step.
    if (data.needsName === true) return { profile: data.profile, needsName: true };
    saveActivePlayer(data.profile);
    return { profile: loadActivePlayer()!, needsName: false };
  } finally {
    // Game uses its own short-lived page-local profile; clear OAuth credentials.
    await client.auth.signOut({ scope: 'local' }).catch(() => {});
  }
}

export async function setGooglePlayerName(profile: PlayerProfile, name: string): Promise<PlayerProfile> {
  const data = await sessionRequest({ action: 'set-google-name', sessionToken: profile.sessionToken, name });
  saveActivePlayer({ ...profile, name: data.name });
  return loadActivePlayer()!;
}

export interface CheaterEntry {
  name: string;
  distinctIpCount: number;
  flaggedAt: string | null;
}

export async function fetchCheaters(): Promise<CheaterEntry[]> {
  const data = await sessionRequest({ action: 'cheaters' });
  return Array.isArray(data.cheaters) ? data.cheaters : [];
}

export async function loginPlayer(
  kind: 'student' | 'guest',
  name: string,
  pin: string,
  forceLogoutOther = false,
  email = ''
): Promise<PlayerProfile> {
  if (loadActivePlayer()) throw new Error('Log out before changing profile.');

  const data = await sessionRequest({
    action: kind === 'guest' ? 'guest-name-login' : 'login',
    kind,
    name,
    pin,
    email,
    deviceId: getOrCreateDeviceId(),
    forceLogoutOther,
  });

  try {
    saveActivePlayer(data.profile);
  } catch (error) {
    await sessionRequest({
      action: 'logout',
      sessionToken: data.profile.sessionToken,
    }).catch(() => {});
    throw error;
  }

  return loadActivePlayer()!;
}

export async function registerGuest(name:string,dob:string,pin:string):Promise<void>{
  await sessionRequest({action:'register-guest',name,dob,pin});
}

export async function resetGuestPin(name:string,dob:string,pin:string):Promise<void>{
  await sessionRequest({action:'reset-guest-pin',name,dob,pin});
}

export async function setGuestRecoveryDob(name:string,dob:string,currentPin:string):Promise<void>{
  await sessionRequest({action:'set-guest-dob',name,dob,pin:currentPin});
}

export async function validatePlayerSession(profile: PlayerProfile): Promise<boolean> {
  if (!profile.sessionToken) return false;

  try {
    await sessionRequest({
      action: 'validate',
      sessionToken: profile.sessionToken,
    });
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (/please log in again|session expired|invalid session|unauthorized/i.test(message)) {
      return false;
    }
    throw error;
  }
}

export async function logoutPlayer(profile: PlayerProfile): Promise<void> {
  await sessionRequest({ action: 'logout', sessionToken: profile.sessionToken });
  clearActivePlayer();
}

/** Only the server-verified admin receives this list; anyone else gets an error. */
export async function fetchStudentIds(sessionToken: string): Promise<string[]> {
  const data = await sessionRequest({ action: 'presence', sessionToken });
  return Array.isArray(data.studentIds)
    ? data.studentIds.filter((id: unknown): id is string => typeof id === 'string')
    : [];
}
