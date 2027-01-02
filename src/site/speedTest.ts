import './header';
import { LAYOUTS, typing, type Layout } from '../express/keys';
import type { Lang } from '../express/words';
import { record } from '../utils/progress';
import { certificate } from './certificate';
import { showProgress } from './header';
import type { Item } from './lessons';
import { LANGS_WITH_WORDS, wordsFor } from './testWords';
import { createTyper, handheld } from './typer';

/** The typing speed test. */
const box = document.getElementById('test')!, asked = new URLSearchParams(location.search);
const NAMES: Record<Lang, string> = { en: 'English', hi: 'Hindi', ur: 'Urdu' };
let lang: Lang = LANGS_WITH_WORDS.find(l => l === asked.get('lang') && !handheld) ?? 'en', layout: Layout = LAYOUTS[lang].find(l => l[0] === asked.get('keys'))?.[0] ?? LAYOUTS[lang][0][0];
let minutes = [1, 3, 5].find(m => String(m) === asked.get('time')) ?? 1, started = 0, ended = false, timer = 0;

box.innerHTML = `<div class="test-set">
<label>Language<select id="t-lang">${LANGS_WITH_WORDS.filter(l => !handheld || l === 'en').map(l => `<option value="${l}">${NAMES[l]}</option>`).join('')}</select></label>
<label id="t-layout-box">Keyboard<select id="t-layout"></select></label>
<label>Time<select id="t-time"><option value="1">1 minute</option><option value="3">3 minutes</option><option value="5">5 minutes</option></select></label>
<div class="test-nums"><div><b id="t-left"></b>Time left</div><div><b id="t-wpm"></b>WPM</div><div><b id="t-acc"></b>Accuracy</div></div></div>
<div id="t-run"><div class="test-text" id="t-text"></div><div class="test-next" id="t-next"></div></div>
<div id="t-end" class="test-end" role="status" hidden></div>
<input id="t-in" class="typing-box" aria-label="Type the text here" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false">`;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const end = $('t-end'), run = $('t-run'), langBox = $<HTMLSelectElement>('t-lang'), layoutBox = $<HTMLSelectElement>('t-layout'), timeBox = $<HTMLSelectElement>('t-time');
const more = (): Item[] => wordsFor(lang, layout).map(word => typing(word, lang, layout) ?? { parts: [...word], strokes: [...word].map((c, part) => ({ key: c, glyph: c, part })) });

const typer = createTyper({
  root: box, text: $('t-text'), next: $('t-next'), input: $<HTMLInputElement>('t-in'), hint: handheld ? 'Tap the text and start typing.' : 'Start typing. The clock begins with your first key.',
  onStart() { started = performance.now(); if (!handheld) box.scrollIntoView({ block: 'nearest' }); timer = window.setInterval(() => { numbers(); if (seconds() >= minutes * 60) finish(); }, 200); },
  onKey() { /* the clock redraws the numbers */ }, onLow() { typer.add(more()); }, onEnd() { /* the text never ends */ },
});
const seconds = () => started ? Math.min(minutes * 60, (performance.now() - started) / 1000) : 0;
const wpm = (s: number) => s > 1 ? Math.round(typer.right / 5 / (s / 60)) : 0;
const accuracy = () => typer.right + typer.wrong ? Math.round((typer.right / (typer.right + typer.wrong)) * 100) : 100;
function numbers() {
  const s = seconds(), left = Math.ceil(minutes * 60 - s);
  $('t-left').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; $('t-wpm').textContent = String(wpm(s)); $('t-acc').textContent = `${accuracy()}%`;
}
function finish() {
  if (ended) return;
  ended = true; clearInterval(timer); typer.stop(); $<HTMLInputElement>('t-in').blur(); numbers();
  const s = minutes * 60, speed = wpm(s), name = `${NAMES[lang]}${lang === 'hi' ? ` (${LAYOUTS.hi.find(l => l[0] === layout)![1]})` : ''}`;
  record('test', { right: typer.right, wrong: typer.wrong, ms: s * 1000 }); showProgress();
  run.hidden = true; end.hidden = false;
  end.innerHTML = `<h2>Time is up</h2><strong>${speed} WPM</strong><p>${accuracy()}% accuracy, ${typer.right} correct and ${typer.wrong} wrong key presses in ${minutes} minute${minutes > 1 ? 's' : ''} of ${name}.</p>
<div class="row"><button type="button" class="play" id="t-again">Test again</button><button type="button" class="play quiet" id="t-cert">Get certificate</button></div><p class="note">${speed < 20 || accuracy() < 90 ? 'Next step: learn the keys one by one.' : 'Next step: play a game to get faster.'} <a href="${speed < 20 || accuracy() < 90 ? '/typing-lessons/' : '/typing-games/'}">${speed < 20 || accuracy() < 90 ? 'Typing lessons' : 'Typing games'}</a></p>`;
  const again = $('t-again'); again.addEventListener('click', () => { reset(); typer.focus(); }); window.setTimeout(() => again.focus({ preventScroll: true }), 900);
  const result = { wpm: speed, accuracy: accuracy(), test: `${minutes} minute ${name} typing test` };
  $('t-cert').addEventListener('click', () => certificate(result));
}
function reset() {
  clearInterval(timer); started = 0; ended = false; run.hidden = false; end.hidden = true;
  typer.reset([...more(), ...more()], lang, layout, lang !== 'en'); numbers();
}
function layouts() {
  layoutBox.replaceChildren(...LAYOUTS[lang].map(([id, name]) => new Option(name, id))); layoutBox.value = layout;
  $('t-layout-box').hidden = LAYOUTS[lang].length < 2;
}
langBox.addEventListener('change', () => { lang = langBox.value as Lang; layout = LAYOUTS[lang][0][0]; layouts(); reset(); typer.focus(); });
layoutBox.addEventListener('change', () => { layout = layoutBox.value as Layout; reset(); typer.focus(); });
timeBox.addEventListener('change', () => { minutes = +timeBox.value; reset(); typer.focus(); });
langBox.value = lang; timeBox.value = String(minutes); layouts(); reset();
if (!handheld) typer.focus();
