import { showProgress } from './header';
import { loadProgress, record, starsFor } from '../utils/progress';
import { keyboard, press } from './keyboard';
import { COURSES, findLesson, lessonItems, nextLesson } from './lessons';
import { createTyper, handheld } from './typer';

/** The lessons page: the list is already in the HTML, this adds the stars, the tabs and the lesson itself. */
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const list = $('lessons'), room = $('lesson'), star = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);
let open = '', started = 0;

room.innerHTML = `<div class="lesson-top"><a href="#" id="l-back">All lessons</a><div><h2 id="l-title"></h2><p id="l-course"></p></div><div class="test-nums"><div><b id="l-wpm">0</b>WPM</div><div><b id="l-acc">100%</b>Accuracy</div></div></div>
<div class="lesson-bar"><i id="l-bar"></i></div><div id="l-run"><div class="test-text" id="l-text"></div><div class="test-next" id="l-next"></div><div id="l-keys"></div></div><div class="test-end" id="l-end" role="status" hidden></div>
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
function light() {
  room.querySelectorAll('.key.on').forEach(e => e.classList.remove('on')); if (!typer.wants || typer.wants === ' ') return;
  const p = press(typer.wants), e = [...room.querySelectorAll<HTMLElement>('.key')].find(k => k.dataset.k === p.key); e?.classList.add('on'); e?.classList.toggle('shift', p.shift);
}
function begin(id: string) {
  const at = findLesson(id)!; open = id; started = 0;
  const items = lessonItems(id); total = items.reduce((n, i) => n + i.strokes.length + 1, -1);
  document.body.classList.add('in-lesson'); list.hidden = true; room.hidden = false; $('l-run').hidden = false; $('l-end').hidden = true;
  $('l-title').textContent = at.lesson.title; $('l-title').lang = at.lesson.kind === 'keys' ? at.course.lang : 'en'; $('l-course').textContent = `${at.course.name}, ${at.unit.name.toLowerCase()}`;
  $('l-wpm').textContent = '0'; $('l-acc').textContent = '100%'; $('l-bar').style.width = '0';
  $('l-keys').innerHTML = handheld && at.course.lang === 'en' ? '' : (handheld ? '<p class="note">This lesson needs a real keyboard. Connect one, or use a computer.</p>' : '') + keyboard(at.course.glyphs, at.course.lang, `${at.course.name} keyboard`);
  $('l-keys').classList.toggle('plain', at.course.lang === 'en');
  typer.reset(items, at.course.lang, at.course.layout, true); light(); window.scrollTo(0, 0); if (!handheld) typer.focus();
}
/** Stars, the next lesson to take and how much of each course is done. */
function marks() {
  const done = loadProgress().lessons;
  for (const c of COURSES) {
    const all = c.units.flatMap(u => u.lessons), n = all.filter(l => done[l.id]).length, first = all.find(l => !done[l.id]);
    $(`n-${c.id}`).textContent = `${n} of ${all.length} done`; $(`b-${c.id}`).style.width = `${(100 * n) / all.length}%`;
    for (const l of all) { const a = document.querySelector<HTMLElement>(`#lessons a[href="#${l.id}"]`)!; a.classList.toggle('next', l === first); a.querySelector('.st')!.textContent = done[l.id] ? star(done[l.id]) : ''; a.querySelector('.go')!.textContent = done[l.id] ? 'Again' : 'Start'; }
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
$('l-back').addEventListener('click', e => { e.preventDefault(); const c = findLesson(open)?.course.id ?? ''; location.hash = c; });
window.addEventListener('hashchange', go); marks(); go();
