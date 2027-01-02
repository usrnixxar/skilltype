import { accuracyOf, clock, dayId, levelOf, loadProgress, progressOwner, storeProgress, wpmOf } from '../utils/progress';

/** Fills the header of the learning pages: level, speed, accuracy, time, the goal of the day and the login. */
const put = (id: string, value: string) => { const e = document.getElementById(id); if (e) e.textContent = value; };
export function showProgress() {
  const p = loadProgress(), l = levelOf(p.xp), bar = document.getElementById('h-bar');
  put('h-level', `${l.rank} (${l.step}/5)`); put('h-left', l.left ? `${l.left.toLocaleString('en-IN')} XP to go` : 'Top level');
  if (bar) bar.style.width = `${Math.round(l.share * 100)}%`;
  put('h-wpm', p.typedMs ? String(wpmOf(p.right, p.typedMs)) : '--'); put('h-acc', p.typedMs ? `${accuracyOf(p)}%` : '--'); put('h-time', p.ms ? clock(p.ms) : '--');
  const today = p.days[dayId()] ?? 0, ring = document.getElementById('h-ring'), goal = document.getElementById('h-goal') as HTMLSelectElement | null;
  put('h-today', clock(today)); if (goal) goal.value = String(p.goal);
  if (ring) ring.style.setProperty('--share', String(Math.min(1, today / (p.goal * 60000))));
  document.querySelectorAll<HTMLElement>('[data-guest]').forEach(e => { e.hidden = progressOwner() !== 'guest'; });
  document.getElementById('h-rocket')?.setAttribute('transform', `translate(0 ${26 - ((l.level - 1) / 24) * 52})`);
}
/**
 * The reading pages run this file inside the HTML, right after the header, so the player's name and level are there
 * before the page is first drawn. The scripts of a page import it again, and then it has nothing more to do.
 */
const root = document.documentElement;
if (!root.dataset.head) {
  root.dataset.head = 'ready';
  document.addEventListener('change', e => { if ((e.target as HTMLElement).id !== 'h-goal') return; storeProgress({ ...loadProgress(), goal: +(e.target as HTMLSelectElement).value }); showProgress(); });
  try {
    const player = JSON.parse(localStorage.getItem('skilltype_active_player') || 'null'), box = document.getElementById('h-login');
    if (box && player?.sessionToken && player.name) { const a = document.createElement('a'); a.href = '/'; a.className = 'sk-me'; a.textContent = player.name; a.title = 'Your account'; box.replaceChildren(a); }
  } catch { /* no saved login */ }
  showProgress();
  window.addEventListener('storage', showProgress);
}
