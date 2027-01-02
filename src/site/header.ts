import { askHome, type MenuAction } from '../utils/menuAction';
import { accountHtml } from './accountHtml';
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
/** The menu of the player and, on phones, the links behind the three lines. One is open at a time. */
function menus() {
  const close = () => {
    let was: HTMLElement | null = null;
    document.querySelectorAll<HTMLElement>('[data-toggle][aria-expanded="true"]').forEach(b => { b.setAttribute('aria-expanded', 'false'); document.getElementById(b.dataset.toggle!)?.classList.remove('open'); was = b; });
    return was as HTMLElement | null;
  };
  document.addEventListener('click', e => {
    const at = e.target as HTMLElement, button = at.closest<HTMLElement>('[data-toggle]');
    if (!button && at.closest('.sk-drop p')) return;
    const was = close();
    if (button) { if (button !== was) { button.setAttribute('aria-expanded', 'true'); document.getElementById(button.dataset.toggle!)?.classList.add('open'); } return; }
    // The home page has the events and the settings and ends the session, so these buttons go there and it does the rest.
    const action = at.closest<HTMLElement>('button[data-act]')?.dataset.act; if (!action || e.defaultPrevented) return;
    askHome(action as MenuAction); location.href = '/';
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close()?.focus(); });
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
    if (box && player?.sessionToken && player.name) { box.innerHTML = accountHtml(player.name); box.closest('.sk-top')!.classList.add('sk-player'); }
  } catch { /* no saved login */ }
  menus();
  showProgress();
  window.addEventListener('storage', showProgress);
  window.addEventListener('pageshow', e => { if (e.persisted) showProgress(); });
}
