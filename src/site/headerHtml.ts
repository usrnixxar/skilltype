import { accountHtml } from './accountHtml';

/** The pictures and the progress strip of the header, shared by the home page and the reading pages. */
export const NAV: [string, string][] = [['/', 'Home'], ['/typing-lessons/', 'Lessons'], ['/typing-speed-test/', 'Tests'], ['/typing-games/', 'Games'], ['/progress/', 'Progress'], ['/blog/', 'Blog']];
const STARS = Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 173 + 31) % 1200}" cy="${(i * 67 + 11) % 190}" r="${i % 4 ? 1.1 : 1.9}"/>`).join('');
const SKY = `<svg class="sk-sky" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#fff" opacity=".65">${STARS}</g><path d="M0 200V168q120-46 260-18t270 4 260-22 220 18 190-12v62z" fill="#0b2b59"/><circle cx="465" cy="56" r="24" fill="#f6a04a"/><ellipse cx="465" cy="58" rx="42" ry="8" fill="none" stroke="#ffd9a8" stroke-width="3" transform="rotate(-16 465 58)"/></svg>`;
/** The rocket climbs with the level: from the ground to the planet. */
const AVATAR = `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="av"><circle cx="60" cy="60" r="60"/></clipPath></defs><g clip-path="url(#av)"><path fill="#123a73" d="M0 0h120v120H0z"/><path fill="#1d5aa6" d="M0 62h120v58H0z"/><g fill="#fff"><circle cx="24" cy="26" r="1.6"/><circle cx="42" cy="12" r="1.2"/><circle cx="98" cy="50" r="1.5"/><circle cx="18" cy="56" r="1.2"/></g><circle cx="92" cy="22" r="11" fill="#f6a04a"/><path d="M0 104q30-14 62-6t58-4v26H0z" fill="#f28c28"/><g id="h-rocket" transform="translate(0 26)"><path d="M60 78l-7-6h14z" fill="#ffd166"/><path d="M48 66l-9 11 12-3zM72 66l9 11-12-3z" fill="#e4572e"/><path d="M60 24c11 9 14 24 12 48H48c-2-24 1-39 12-48z" fill="#f4f8ff"/><path d="M60 24c5 4 8.6 9 10.5 15h-21C51.4 33 55 28 60 24z" fill="#f28c28"/><circle cx="60" cy="50" r="6" fill="#123a73" stroke="#9cc4f2" stroke-width="2.5"/></g></g></svg>`;
const ICON = {
  speed: '<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M7 31a16 16 0 1 1 30 0" fill="none" stroke="#3b6ba8" stroke-width="5" stroke-linecap="round"/><path d="M7 31a16 16 0 0 1 20-21" fill="none" stroke="#f9a03f" stroke-width="5" stroke-linecap="round"/><path d="M22 27l9-10" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><circle cx="22" cy="27" r="4" fill="#fff"/></svg>',
  accuracy: '<svg viewBox="0 0 44 44" aria-hidden="true"><rect x="5" y="7" width="34" height="30" rx="7" fill="#2c6fbd"/><rect x="5" y="7" width="34" height="25" rx="7" fill="#dcebff"/><path d="M14 19l6 6 11-12" fill="none" stroke="#1f9d61" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  time: '<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M12 5h20M12 39h20" stroke="#f9a03f" stroke-width="4" stroke-linecap="round"/><path d="M14 7h16c0 9-5 11-5 15s5 6 5 15H14c0-9 5-11 5-15s-5-6-5-15z" fill="#dcebff"/><path d="M17 35c1-5 5-6 5-9 0 3 4 4 5 9zM17.5 13h9c-1 3-4.5 4-4.5 7 0-3-3.5-4-4.5-7z" fill="#f28c28"/></svg>',
};
/** `id`s are filled by header.ts. */
export const STRIP = `<section class="sk-strip" aria-label="Your progress"><div class="sk-in"><a class="sk-avatar" href="/progress/#levels" aria-label="Levels">${AVATAR}</a>
<div class="sk-level"><i id="h-bar"></i><strong id="h-level">Trainee (1/5)</strong><span id="h-left">400 XP to go</span></div>
<dl><div>${ICON.speed}<dt>Avg. speed</dt><dd><span id="h-wpm">--</span> <small>WPM</small></dd></div><div>${ICON.accuracy}<dt>Avg. accuracy</dt><dd id="h-acc">--</dd></div><div>${ICON.time}<dt>Typing time</dt><dd id="h-time">--</dd></div></dl>
<div class="sk-goal" id="h-ring"><div><span>Daily goal</span><strong id="h-today">00:00</strong><label><span class="sk-sr">Minutes a day</span><select id="h-goal" autocomplete="off">${[5, 10, 15, 30, 60].map(m => `<option value="${m}"${m === 15 ? ' selected' : ''}>of ${m} min</option>`).join('')}</select></label></div></div></div></section>`;
/** For players without a login. header.ts shows it. */
export const SAVE_BAR = `<div class="sk-save" data-guest hidden><p>Create a free account to save your progress and get a free typing certificate!</p><a href="/?login=home" data-login="home">Log in</a><a class="sk-create" href="/?login=guest" data-login="guest">Create free account</a></div>`;
/** The inside of `<header class="sk-top sk-tall">`. On phones the links are behind the button with three lines. */
export function headerHtml(path = '/', name = ''): string {
  const here = (h: string) => h === path || (h === '/typing-games/' && path.startsWith('/games/')) || (h === '/blog/' && path.startsWith('/blog/'));
  return `${SKY}<div class="sk-in"><div class="sk-brand"><a class="sk-logo" href="/"><img src="/skillence-academy-logo.png" alt="Skillence Academy" width="54" height="54"><span>skilltype<b>.in</b></span></a></div>
<div class="sk-bar"><div class="sk-links" id="h-links"><nav aria-label="Main">${NAV.map(([h, n]) => `<a href="${h}"${here(h) ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav><a class="sk-more" href="/?login=home" data-act="login">Log in</a></div><div class="sk-login" id="h-login">${accountHtml(name)}</div>
<button type="button" class="sk-burger" data-toggle="h-links" aria-expanded="false" aria-controls="h-links" aria-label="Menu"><i></i><i></i><i></i></button></div></div>`;
}
