import { showProgress } from './header';
import { loadProgress, record, starsFor } from '../utils/progress';
import { createBoard } from './hands';
import { press, sign } from './keyboard';
import { COURSES, findLesson, lessonItems, nextLesson } from './lessons';
import { createTyper, handheld } from './typer';

/** The lessons page: the list is already in the HTML, this adds the stars, the tabs and the lesson itself. */
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const list = $('lessons'), room = $('lesson'), star = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);
let open = '', started = 0, board: ReturnType<typeof createBoard> | null = null, intro = 0;
let showHands = true; try { showHands = localStorage.getItem('skilltype_hands') !== 'off'; } catch { /* keep them on */ }
/** A friendly key with a graduation cap. */
const BUDDY = `<svg class="buddy" viewBox="0 0 120 120" aria-hidden="true"><rect x="18" y="36" width="84" height="78" rx="16" fill="#a9c4e6"/><rect x="18" y="32" width="84" height="72" rx="16" fill="#f3f8ff"/><rect x="27" y="38" width="66" height="56" rx="11" fill="#fff" stroke="#d5e3f5" stroke-width="2"/><g fill="#123a73"><ellipse cx="48" cy="62" rx="4.5" ry="6"/><ellipse cx="72" cy="62" rx="4.5" ry="6"/></g><path d="M49 77q11 10 22 0" fill="none" stroke="#123a73" stroke-width="4" stroke-linecap="round"/><g fill="#ffb9a0"><circle cx="38" cy="73" r="4"/><circle cx="82" cy="73" r="4"/></g><path d="M60 6l46 17-46 17-46-17z" fill="#f28c28"/><path d="M36 31v11q24 10 48 0V31L60 40z" fill="#d8741a"/><path d="M98 26v19" stroke="#ffd166" stroke-width="3"/><circle cx="98" cy="48" r="5" fill="#ffd166"/></svg>`.replace(/(\.\d)00/g, '$1');

room.innerHTML = `<div class="lesson-top"><a href="#" id="l-back">« All lessons</a><div><h2 id="l-title"></h2><p id="l-course"></p></div><div class="lesson-tools"><button type="button" id="l-redo">Start again</button><button type="button" id="l-hands"></button></div><div class="test-nums"><div><b id="l-wpm">0</b>WPM</div><div><b id="l-acc">100%</b>Accuracy</div></div></div>
<div class="lesson-bar"><i id="l-bar"></i></div><div id="l-run"><div class="coach" id="l-coach" hidden>${BUDDY}<div class="say"><p id="l-how"></p><p class="press" id="l-press"></p><p class="dots" id="l-dots" aria-hidden="true"></p></div></div><div id="l-line"><div class="test-text" id="l-text"></div><div class="test-next" id="l-next"></div></div><div id="l-keys"></div></div><div class="test-end" id="l-end" role="status" hidden></div>
<input id="l-in" class="typing-box" aria-label="Type the text here" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false">`;

let total = 1;
const ms = () => started ? performance.now() - started : 0, accuracy = () => typer.right + typer.wrong ? Math.round((100 * typer.right) / (typer.right + typer.wrong)) : 100;
const speed = () => ms() > 1500 ? Math.round(typer.right / 5 / (ms() / 60000)) : 0;
const typer = createTyper({
  root: room, text: $('l-text'), next: $('l-next'), input: $<HTMLInputElement>('l-in'), hint: handheld ? 'Tap the text and start typing.' : 'Put your index fingers on F and J, then type.',
  onStart() { started = performance.now(); }, onLow() { /* a lesson has an end */ },
  onKey() { $('l-wpm').textContent = String(speed()); $('l-acc').textContent = `${accuracy()}%`; $('l-bar').style.width = `${(100 * typer.right) / total}%`; light(); },
  onEnd() {
    const wpm = speed(), a = accuracy(), stars = starsFor(a), next = nextLesson(open);
    record('lesson', { right: typer.right, wrong: typer.wrong, ms: ms() }, open); showProgress(); marks(); $<HTMLInputElement>('l-in').blur();
    $('l-run').hidden = true; const end = $('l-end'); end.hidden = false;
    end.innerHTML = `<p class="stars" aria-label="${stars} of 3 stars">${star(stars)}</p><h2>Lesson complete</h2><p>${wpm} WPM with ${a}% accuracy.${stars < 3 ? ' Reach 97% accuracy for all three stars.' : ''}</p><div class="row">${next ? `<a class="play" id="l-go" href="#${next.id}">Next lesson</a>` : '<a class="play" id="l-go" href="/typing-speed-test/">Take the speed test</a>'}<button type="button" class="play quiet" id="l-again">Practise again</button></div>`;
    $('l-again').addEventListener('click', () => begin(open)); window.setTimeout(() => $('l-go')?.focus({ preventScroll: true }), 700);
  },
});
/** Shows the next key on the keyboard and, while a key is new, what to do with which finger. */
function light() {
  const want = typer.wants, [word, at] = typer.place, coach = word < intro && want !== '';
  board?.show(want); $('l-coach').hidden = !coach; $('l-line').hidden = coach; if (!coach) return;
  const c = findLesson(open)!.course, p = want === ' ' ? null : press(want), big = $('l-press'), cap = (t: string) => { const k = document.createElement('kbd'); k.textContent = t; return k; };
  $('l-how').textContent = p ? `Use your ${p.finger}${p.shift ? ', and hold Shift with the other hand' : ''}` : 'Use your thumb';
  big.replaceChildren();
  if (!p) big.append('Press the ', cap('Space'), ' bar');
  else { if (p.shift) big.append('Type ', cap('Shift'), ' + ', cap(p.key.toUpperCase())); else big.append('Type the ', cap(p.key.toUpperCase()), ' key'); if (c.lang !== 'en') { const g = document.createElement('span'); g.lang = c.lang; g.textContent = sign(c.glyphs[want]); big.append(' for ', g); } }
  $('l-dots').innerHTML = [0, 1, 2, 3].map(i => `<i class="${i < at ? 'on' : ''}"></i>`).join('');
}
function begin(id: string) {
  const at = findLesson(id)!; open = id; started = 0;
  const items = lessonItems(id); total = items.reduce((n, i) => n + i.strokes.length + 1, -1);
  document.body.classList.add('in-lesson'); list.hidden = true; room.hidden = false; $('l-run').hidden = false; $('l-end').hidden = true;
  $('l-title').textContent = at.lesson.title; $('l-title').lang = at.lesson.kind === 'keys' ? at.course.lang : 'en'; $('l-course').textContent = `${at.course.name}, ${at.unit.name.toLowerCase()}`;
  $('l-wpm').textContent = '0'; $('l-acc').textContent = '100%'; $('l-bar').style.width = '0';
  const phoneText = handheld && at.course.lang === 'en'; intro = at.lesson.keys.length; board = null;
  $('l-keys').innerHTML = handheld && !phoneText ? '<p class="note">This lesson needs a real keyboard. Connect one, or use a computer.</p><div></div>' : '<div></div>';
  if (!phoneText) { board = createBoard($('l-keys').lastElementChild as HTMLElement, at.course.glyphs, at.course.lang, `${at.course.name} keyboard`); board.hands(showHands); }
  $('l-hands').hidden = phoneText; $('l-hands').textContent = showHands ? 'Hide hands' : 'Show hands';
  typer.reset(items, at.course.lang, at.course.layout, true); light(); window.scrollTo(0, 0); if (!handheld) typer.focus();
}
/** Stars, the next lesson to take and how much of each course is done. */
function marks() {
  const done = loadProgress().lessons;
  for (const c of COURSES) {
    const all = c.units.flatMap(u => u.lessons), n = all.filter(l => done[l.id]).length, first = all.find(l => !done[l.id]);
    $(`n-${c.id}`).textContent = `${n} of ${all.length} done`; $(`b-${c.id}`).style.width = `${(100 * n) / all.length}%`;
    for (const l of all) { const a = document.querySelector<HTMLElement>(`#lessons a[href="#${l.id}"]`)!; a.classList.toggle('next', l === first); a.classList.toggle('done', !!done[l.id]); a.querySelector('.st')!.textContent = done[l.id] ? star(done[l.id]) : ''; a.querySelector('.go')!.textContent = done[l.id] ? 'Again' : 'Start'; }
  }
}
function tab(id: string) {
  document.querySelectorAll<HTMLElement>('.course').forEach(e => { e.hidden = e.id !== `c-${id}`; });
  document.querySelectorAll<HTMLAnchorElement>('.course-tabs a').forEach(a => { if (a.hash === `#${id}`) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
}
function go() {
  const id = location.hash.slice(1), at = findLesson(id);
  if (at) { tab(at.course.id); begin(id); return; }
  typer.stop(); const back = open ? findLesson(open)!.course.id : ''; open = ''; document.body.classList.remove('in-lesson'); room.hidden = true; list.hidden = false;
  tab(COURSES.find(c => c.id === id)?.id ?? (back || 'english'));
}
$('l-redo').addEventListener('click', () => begin(open));
$('l-hands').addEventListener('click', () => { showHands = !showHands; try { localStorage.setItem('skilltype_hands', showHands ? 'on' : 'off'); } catch { /* this visit only */ } board?.hands(showHands); $('l-hands').textContent = showHands ? 'Hide hands' : 'Show hands'; typer.focus(); });
$('l-back').addEventListener('click', e => { e.preventDefault(); const c = findLesson(open)?.course.id ?? ''; location.hash = c; });
$('l-coach').addEventListener('click', typer.focus);
/** A lesson further down than the current one: ask first. */
const ask = document.createElement('dialog'); ask.className = 'ask'; ask.setAttribute('aria-labelledby', 'ask-t'); ask.setAttribute('aria-describedby', 'ask-p');
ask.innerHTML = `<button type="button" class="ask-x" data-close aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button><span class="ask-i"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7v.1"/></svg></span><h2 id="ask-t">Skip ahead?</h2><p id="ask-p"></p><div class="row"><button type="button" class="ask-skip" id="ask-go">Skip ahead</button><button type="button" class="ask-back" data-close autofocus>Go back</button></div>`;
document.body.append(ask); let wanted = '';
list.addEventListener('click', e => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('.lesson-list a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.matches('.done,.next')) return;
  const now = a.closest('.course')!.querySelector('a.next'); if (!now) return;
  e.preventDefault(); wanted = a.hash;
  $('ask-p').textContent = `Each lesson builds on the one before it. You are on lesson ${now.querySelector('.no')!.textContent}, and this is lesson ${a.querySelector('.no')!.textContent}.`;
  ask.showModal();
});
ask.addEventListener('click', e => { if (e.target === ask || (e.target as HTMLElement).closest('[data-close]')) ask.close(); });
$('ask-go').addEventListener('click', () => { ask.close(); location.hash = wanted; });
window.addEventListener('hashchange', go); marks(); go();
