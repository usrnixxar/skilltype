import { hits, LAYOUTS, typing, type Layout, type Stroke } from '../express/keys';
import { LANGS_WITH_WORDS, wordsFor } from './testWords';
import type { Lang } from '../express/words';

/** The typing speed test. Plain DOM, so this page stays small and opens fast. */
const box = document.getElementById('test')!;
const phone = matchMedia('(pointer: coarse) and (max-width: 1180px)').matches && !/Windows|CrOS/.test(navigator.userAgent);
const NAMES: Record<Lang, string> = { en: 'English', hi: 'Hindi', ur: 'Urdu' };
const asked = new URLSearchParams(location.search).get('lang') as Lang | null;
let lang: Lang = !phone && asked && LANGS_WITH_WORDS.includes(asked) ? asked : 'en', layout: Layout = LAYOUTS[lang][0][0], minutes = 1;

interface Word { parts: string[]; strokes: Stroke[]; el: HTMLElement }
let words: Word[] = [], at = 0, key = 0, right = 0, wrong = 0, started = 0, ended = false, timer = 0;

box.innerHTML = `<div class="test-set">
<label>Language<select id="t-lang">${LANGS_WITH_WORDS.filter(l => !phone || l === 'en').map(l => `<option value="${l}">${NAMES[l]}</option>`).join('')}</select></label>
<label id="t-layout-box">Keyboard<select id="t-layout"></select></label>
<label>Time<select id="t-time"><option value="1">1 minute</option><option value="3">3 minutes</option><option value="5">5 minutes</option></select></label>
<div class="test-nums"><div><b id="t-left"></b>Time left</div><div><b id="t-wpm"></b>WPM</div><div><b id="t-acc"></b>Accuracy</div></div></div>
<div id="t-run"><div class="test-text" id="t-text"></div><div class="test-next" id="t-next"></div></div>
<div id="t-end" class="test-end" role="status" hidden></div>
<input id="t-in" aria-label="Type the text here" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false">`;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const input = $<HTMLInputElement>('t-in'), text = $('t-text'), next = $('t-next'), end = $('t-end'), run = $('t-run');
const langBox = $<HTMLSelectElement>('t-lang'), layoutBox = $<HTMLSelectElement>('t-layout'), timeBox = $<HTMLSelectElement>('t-time');

function addWords() {
  for (const word of wordsFor(lang, layout)) {
    const typed = typing(word, lang, layout) ?? { parts: [...word], strokes: [...word].map((c, part) => ({ key: c, glyph: c, part })) };
    const el = document.createElement('span'); el.className = 'w'; el.textContent = word;
    text.append(el); words.push({ ...typed, el });
  }
}
const seconds = () => started ? Math.min(minutes * 60, (performance.now() - started) / 1000) : 0;
const wpm = (s: number) => s > 1 ? Math.round(right / 5 / (s / 60)) : 0;
const accuracy = () => right + wrong ? Math.round((right / (right + wrong)) * 100) : 100;

function numbers() {
  const s = seconds(), left = Math.ceil(minutes * 60 - s);
  $('t-left').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  $('t-wpm').textContent = String(wpm(s)); $('t-acc').textContent = `${accuracy()}%`;
}
/** The typed part of the word is one piece, so joined Hindi and Urdu letters keep their shape. */
function paint() {
  const w = words[at], stroke = w.strokes[key], parts = stroke ? stroke.part : w.parts.length;
  w.el.className = 'w now'; w.el.replaceChildren();
  const done = document.createElement('i'); done.textContent = w.parts.slice(0, parts).join('');
  w.el.append(done, w.parts.slice(parts).join(''));
  text.scrollTop = Math.max(0, w.el.offsetTop - w.el.offsetHeight * 0.9);
  next.replaceChildren();
  if (!started) { const b = document.createElement('span'); b.textContent = phone ? 'Tap the text and start typing.' : 'Start typing. The clock begins with your first key.'; next.append(b); }
  if (lang !== 'en' || !stroke) {
    const k = document.createElement('span'); k.append('Next key: ');
    const names = stroke ? keyNames(stroke.key) : ["Space"];
    names.forEach((n, i) => { if (i) k.append(' + '); const e = document.createElement('kbd'); e.textContent = n; k.append(e); });
    next.append(k);
  }
}
const PLAIN = "`1234567890-=qwertyuiop[]\\asdfghjkl;'zxcvbnm,./", UPPER = '~!@#$%^&*()_+QWERTYUIOP{}|ASDFGHJKL:"ZXCVBNM<>?';
const keyNames = (k: string) => { const i = UPPER.indexOf(k); return i < 0 ? [k.toUpperCase()] : ['Shift', PLAIN[i].toUpperCase()]; };

function press(c: string) {
  if (ended) return;
  const w = words[at], stroke = w.strokes[key];
  if (!started) {
    if (c === ' ') return;
    started = performance.now(); timer = window.setInterval(() => { numbers(); if (seconds() >= minutes * 60) finish(); }, 200);
  }
  if (stroke ? hits(stroke, c, layout) && (layout !== 'qwerty' || c === stroke.key) : c === ' ') {
    right++; w.el.classList.remove('bad');
    if (stroke) key++; else { w.el.className = 'w ok'; w.el.textContent = w.parts.join(''); at++; key = 0; if (at > words.length - 25) addWords(); }
    paint();
  } else { wrong++; w.el.classList.add('bad'); window.setTimeout(() => w.el.classList.remove('bad'), 160); }
}
function finish() {
  ended = true; clearInterval(timer); input.blur(); numbers();
  const s = minutes * 60, speed = wpm(s), name = `${NAMES[lang]}${lang === 'hi' ? ` (${LAYOUTS.hi.find(l => l[0] === layout)![1]})` : ''}`;
  run.hidden = true; end.hidden = false;
  end.innerHTML = `<h2>Time is up</h2><strong>${speed} WPM</strong><p>${accuracy()}% accuracy, ${right} correct and ${wrong} wrong key presses in ${minutes} minute${minutes > 1 ? 's' : ''} of ${name}.</p>
<button type="button" class="play" id="t-again">Test again</button><p class="note">${speed < 20 || accuracy() < 90 ? 'Next step: slow down and aim for 95% accuracy.' : 'Next step: play a game to get faster.'} <a href="${lang === 'en' ? '/typing-games/' : lang === 'hi' ? '/hindi-typing-game/' : '/urdu-typing-game/'}">Practise with a typing game</a></p>`;
  const again = $('t-again'); again.addEventListener('click', () => { reset(); focus(); }); window.setTimeout(() => again.focus({ preventScroll: true }), 900);
}
function reset() {
  clearInterval(timer); words = []; at = key = right = wrong = started = 0; ended = false;
  text.replaceChildren(); text.lang = lang; text.scrollTop = 0; run.hidden = false; end.hidden = true;
  addWords(); addWords(); numbers(); paint();
}
function layouts() {
  layoutBox.replaceChildren(...LAYOUTS[lang].map(([id, name]) => new Option(name, id))); layout = LAYOUTS[lang][0][0];
  $('t-layout-box').hidden = LAYOUTS[lang].length < 2;
}
const focus = () => input.focus({ preventScroll: true });
langBox.addEventListener('change', () => { lang = langBox.value as Lang; layouts(); reset(); focus(); });
layoutBox.addEventListener('change', () => { layout = layoutBox.value as Layout; reset(); focus(); });
timeBox.addEventListener('change', () => { minutes = +timeBox.value; reset(); focus(); });
run.addEventListener('click', focus);

// The box is emptied after every letter. A phone keyboard that has not noticed yet sends the earlier letters
// again: only what follows them is new.
let was = '';
input.addEventListener('input', () => {
  const now = input.value, fresh = was && now.length > was.length && now.startsWith(was) ? now.slice(was.length) : now;
  was = now; input.value = '';
  for (const c of fresh) press(c);
});
document.addEventListener('keydown', e => {
  if (ended || e.target === input || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || (e.target as HTMLElement).closest('select,button,a')) return;
  // Space scrolls the page until the test has started.
  if (e.key === ' ' && !started) return;
  const r = box.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  e.preventDefault(); focus(); press(e.key);
});
langBox.value = lang; layouts(); reset();
if (!phone) focus();
