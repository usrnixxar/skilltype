import './header';
import { badges, loadProgress, progressOwner, streaks } from '../utils/progress';
import { ALL } from './lessons';

/** The progress page: badges by group, with a summary first. */
const root = document.getElementById('progress')!;
function draw() {
  const p = loadProgress(), groups = badges(p, ALL.length), got = groups.map(g => g.steps.filter(s => g.value >= s).length), sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const all = sum(groups.map(g => g.steps.length)), id = groups.find(g => g.id === location.hash.slice(1))?.id ?? '', g = groups.find(x => x.id === id), streak = streaks(p.days);
  const bar = (name: string, n: number, of: number, href = '') => { const inner = `<span>${name}</span><small>${n} of ${of}</small><i style="width:${(100 * n) / of}%"></i>`; return href ? `<a class="meter" href="${href}">${inner}</a>` : `<div class="meter big">${inner}</div>`; };
  root.innerHTML = `<nav class="side" aria-label="Progress"><a href="#summary"${g ? '' : ' aria-current="true"'}>Summary</a>${groups.map(x => `<a href="#${x.id}"${x === g ? ' aria-current="true"' : ''}>${x.name}</a>`).join('')}</nav><section class="panel">${g
    ? `<h2>${g.name}</h2><p>${g.about}</p><p class="now">${g.id === 'levels' ? `You are at level ${g.value}.` : g.value ? `You are at ${g.value.toLocaleString('en-IN')}${g.unit === '%' ? '%' : ` ${g.unit}`}.` : 'Nothing here yet.'}${g.id === 'streak' && streak.now ? ` Your streak now: ${streak.now} day${streak.now > 1 ? 's' : ''}.` : ''}</p><ul class="badges">${g.steps.map(s => `<li class="${g.value >= s ? 'got' : ''}"><b>${g.label(s)}</b><small>${g.value >= s ? 'Earned' : 'Not yet'}</small></li>`).join('')}</ul>`
    : `<h2>Summary</h2>${bar('Badges earned', sum(got), all)}<div class="meters">${groups.map((x, i) => bar(x.name, got[i], x.steps.length, `#${x.id}`)).join('')}</div>`}</section>`;
}
if (progressOwner() === 'guest') document.getElementById('guest-note')!.hidden = false;
window.addEventListener('hashchange', draw); window.addEventListener('storage', draw); draw();
