import { isHandheld } from '../utils/device';
import { hits, type Layout } from '../express/keys';
import type { Item } from './lessons';
import { press } from './keyboard';

export const handheld = isHandheld();
/** The line of text that is typed, for the speed test and the lessons. Plain DOM, so these pages open fast. */
export function createTyper(o: { root: HTMLElement; text: HTMLElement; next: HTMLElement; input: HTMLInputElement; hint: string; onStart(): void; onKey(): void; onLow(): void; onEnd(): void }) {
  let words: (Item & { el: HTMLElement })[] = [], at = 0, key = 0, layout: Layout = 'qwerty', guide = false, on = false;
  const t = {
    right: 0, wrong: 0, started: false,
    /** Which word is being typed, and which key of it. */
    get place() { return [at, key] as const; },
    /** The key that comes next, or a space. */
    get wants() { const w = words[at]; return w ? w.strokes[key]?.key ?? ' ' : ''; },
    add(items: Item[]) { for (const item of items) { const el = document.createElement('span'); el.className = 'w'; el.textContent = item.parts.join(''); o.text.append(el); words.push({ ...item, el }); } },
    reset(items: Item[], lang: string, keyboard: Layout, showKeys: boolean) {
      words = []; at = key = t.right = t.wrong = 0; t.started = false; on = true; layout = keyboard; guide = showKeys;
      o.text.replaceChildren(); o.text.lang = lang; o.text.scrollTop = 0; t.add(items); paint();
    },
    stop() { on = false; },
    focus() { o.input.focus({ preventScroll: true }); },
  };
  /** The typed part of the word is one piece, so joined Hindi and Urdu letters keep their shape. */
  function paint() {
    const w = words[at]; if (!w) return;
    const stroke = w.strokes[key], parts = stroke ? stroke.part : w.parts.length, done = document.createElement('i');
    done.textContent = w.parts.slice(0, parts).join(''); w.el.className = 'w now'; w.el.replaceChildren(done, w.parts.slice(parts).join(''));
    o.text.scrollTop = Math.max(0, w.el.offsetTop - w.el.offsetHeight * 0.9);
    o.next.replaceChildren();
    const say = (s: string) => { const e = document.createElement('span'); e.textContent = s; o.next.append(e); return e; };
    if (!t.started) say(o.hint);
    if (guide || !stroke) {
      const e = say('Next key: '), p = stroke && press(stroke.key), names = p ? [...(p.shift ? ['Shift'] : []), p.key.toUpperCase()] : ['Space'];
      names.forEach((n, i) => { if (i) e.append(' + '); const k = document.createElement('kbd'); k.textContent = n; e.append(k); });
      if (guide && !handheld) say(p ? p.finger : 'thumb');
    }
  }
  function type(c: string) {
    const w = words[at]; if (!on || !w) return;
    const stroke = w.strokes[key];
    if (!t.started) { if (c === ' ') return; t.started = true; o.onStart(); }
    if (stroke ? hits(stroke, c, layout) && (layout !== 'qwerty' || c === stroke.key) : c === ' ') {
      t.right++; w.el.classList.remove('bad');
      if (stroke) key++;
      // The last word of a lesson needs no space.
      if (!stroke || (key === w.strokes.length && at === words.length - 1)) { w.el.className = 'w ok'; w.el.textContent = w.parts.join(''); at++; key = 0; if (at > words.length - 25) o.onLow(); }
      if (at >= words.length) { on = false; o.onKey(); o.onEnd(); return; }
      paint();
    } else { t.wrong++; w.el.classList.add('bad'); window.setTimeout(() => w.el.classList.remove('bad'), 160); }
    o.onKey();
  }
  // The box is emptied after every letter. A phone keyboard that has not noticed yet sends the earlier letters
  // again: only what follows them is new.
  let was = '';
  o.input.addEventListener('input', () => {
    const now = o.input.value, fresh = was && now.length > was.length && now.startsWith(was) ? now.slice(was.length) : now;
    was = now; o.input.value = '';
    for (const c of fresh) type(c);
  });
  document.addEventListener('keydown', e => {
    if (!on || e.target === o.input || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || (e.target as HTMLElement).closest('select,button,a,input')) return;
    if (e.key === ' ' && !t.started) return; // Space scrolls the page until typing has started.
    const r = o.root.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    e.preventDefault(); t.focus(); type(e.key);
  });
  o.text.addEventListener('click', t.focus);
  return t;
}
