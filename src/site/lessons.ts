import { COMMON_WORDS } from '../data/wordLists';
import { typing, type Layout, type Stroke } from '../express/keys';
import { WORDS, type Lang } from '../express/words';
import { INSCRIPT_KEYS, KRUTI_KEYS, sign, URDU_KEYS } from './keyboard';
import { ENGLISH } from './sentences';

/** One piece of text between two spaces. */
export interface Item { parts: string[]; strokes: Stroke[] }
/** `keys` are the new keys of a lesson. A review has none. */
export interface Lesson { id: string; title: string; keys: string; kind: 'keys' | 'review' | 'capitals' | 'sentences' }
export interface Course { id: string; name: string; about: string; lang: Lang; layout: Layout; glyphs: Record<string, string>; units: { name: string; lessons: Lesson[] }[] }

const ENGLISH_KEYS = Object.fromEntries([..."abcdefghijklmnopqrstuvwxyz;,./'1234567890"].map(c => [c, c]));
const upper = (k: string) => /[A-Z]/.test(k) ? `Shift ${k}` : k.toUpperCase();

function course(id: string, name: string, about: string, lang: Lang, layout: Layout, glyphs: Record<string, string>, units: [string, string][]): Course {
  let n = 0;
  return { id, name, about, lang, layout, glyphs, units: units.map(([unit, list]) => ({
    name: unit,
    lessons: list.split(' ').map(keys => {
      const kind = keys === 'REVIEW' ? 'review' as const : keys === 'CAPS' ? 'capitals' as const : keys === 'TEXT' ? 'sentences' as const : 'keys' as const;
      const title = kind === 'review' ? `Review: ${unit.toLowerCase()}` : kind === 'capitals' ? 'Capital letters with Shift' : kind === 'sentences' ? 'Full sentences'
        : /^\d+$/.test(keys) ? `Numbers ${[...keys].join(', ')}` : lang === 'en' ? [...keys].map(upper).join(' and ') : [...keys].map(k => sign(glyphs[k])).join(lang === 'ur' ? ' اور ' : ' और ');
      return { id: `${id}-${++n}`, title, keys: kind === 'keys' ? keys : '', kind };
    }),
  })) };
}
export const COURSES: Course[] = [
  course('english', 'English', 'From the F and J keys to full sentences.', 'en', 'qwerty', ENGLISH_KEYS, [
    ['Home row', 'fj dk sl a; gh REVIEW'], ['Top row', 'ei ru ty wo qp REVIEW'], ['Bottom row', 'vm bn c, x. z/ REVIEW'], ['Real text', 'CAPS 12345 67890 TEXT TEXT'],
  ]),
  course('kruti', 'Hindi Kruti Dev', 'The typewriter layout that many offices and exams use.', 'hi', 'kruti', KRUTI_KEYS, [
    ['Home row', 'dk jl sg fh a; REVIEW'], ['Top row', 'ru ei yt wo qp REVIEW'], ['Bottom row', 'vc xn bm z, REVIEW'], ['Two-key letters', "[? ./ FH '\" REVIEW"], ['Shift letters', 'VB M< N> SQ REVIEW'], ['Half letters', 'DLR UIE YTC {=K REVIEW'],
  ]),
  course('inscript', 'Hindi InScript', 'The standard Hindi layout of computers and phones.', 'hi', 'inscript', INSCRIPT_KEYS, [
    ['Home row', "kj lh fs ad g; ' REVIEW"], ['Top row', 'er uy io tw p[ REVIEW'], ['Bottom row', 'vn cm b/ x REVIEW'], ['Shift letters', 'DE FR GT SA KI LO HY :P "{ CM < REVIEW'],
  ]),
  course('urdu', 'Urdu Phonetic', 'Letters on the English keys with the same sound.', 'ur', 'phonetic', URDU_KEYS, [
    ['Home row', 'ak sl dj fh g REVIEW'], ['Top row', 'ro ei tp wy qu REVIEW'], ['Bottom row', 'bn vm cx z REVIEW'], ['Shift letters', 'AT HN KG SJ RD ZC VX U REVIEW'],
  ]),
];
export const ALL = COURSES.flatMap(c => c.units.flatMap(u => u.lessons.map(lesson => ({ course: c, unit: u, lesson }))));
export const findLesson = (id: string) => ALL.find(x => x.lesson.id === id);
export const nextLesson = (id: string) => { const i = ALL.findIndex(x => x.lesson.id === id), n = ALL[i + 1]; return n && n.course === ALL[i].course ? n.lesson : null; };

const pick = <T,>(list: readonly T[], r: () => number) => list[Math.floor(r() * list.length)];
const text = (s: string): Item => ({ parts: [...s], strokes: [...s].map((c, part) => ({ key: c, glyph: c, part })) });
function pool(lang: Lang): string[] {
  const words = WORDS[lang].flatMap(g => g.split(' '));
  return lang === 'en' ? [...new Set([...words, ...COMMON_WORDS.short, ...COMMON_WORDS.medium, ...COMMON_WORDS.long, ...'all ask dad sad fall lad salad flask glass hall half had has gas add ash as a shall flash dash hash sash lass'.split(' ')])].filter(w => /^[a-z]+$/.test(w)) : words;
}

/** The text of a lesson: first the new keys alone, then mixed with the known ones, then words that need only known keys. */
export function lessonItems(id: string, r = Math.random): Item[] {
  const at = findLesson(id); if (!at) return [];
  const { course: c, lesson, unit } = at;
  if (lesson.kind === 'sentences') { const a = pick(ENGLISH, r); let b = pick(ENGLISH, r); while (b === a) b = pick(ENGLISH, r); return `${a} ${b}`.split(' ').map(text); }
  const names = 'Asha Bilal Chitra Delhi Esha Farhan Goa Harish India Jaipur Kabir Lucknow Mumbai Nadia Omar Patna Qutub Ravi Sunday Tara Uday Varanasi Wasim Xavier Yusuf Zoya'.split(' ');
  if (lesson.kind === 'capitals') return Array.from({ length: 26 }, (_, i) => text(names[(i * 7 + 3) % 26]));
  const upTo = ALL.filter(x => x.course === c).map(x => x.lesson), known = new Set(upTo.slice(0, upTo.indexOf(lesson) + 1).flatMap(l => [...l.keys]));
  const fresh = lesson.keys ? [...lesson.keys] : [...new Set(unit.lessons.flatMap(l => [...l.keys]))], old = [...known].filter(k => !fresh.includes(k));
  const group = (from: string[], mix: string[], n: number): Item => {
    const keys = Array.from({ length: n }, (_, i) => mix.length && i % 2 ? pick(mix, r) : pick(from, r));
    if (!keys.some(k => from.includes(k))) keys[0] = from[0];
    return { parts: keys.map(k => sign(c.glyphs[k])), strokes: keys.map((k, part) => ({ key: k, glyph: c.glyphs[k], part })) };
  };
  const out: Item[] = [];
  if (lesson.keys) {
    for (const k of fresh) out.push({ parts: Array(4).fill(sign(c.glyphs[k])), strokes: Array.from({ length: 4 }, (_, part) => ({ key: k, glyph: c.glyphs[k], part })) });
    for (let i = 0; i < 8; i++) out.push(group(fresh, [], 4));
    if (old.length) for (let i = 0; i < 6; i++) out.push(group(fresh, old, 4));
  }
  const words = pool(c.lang).flatMap(w => { const t = typing(w, c.lang, c.layout); return t && t.strokes.every(s => known.has(s.key)) ? [t] : []; });
  const best = words.filter(w => w.strokes.some(s => fresh.includes(s.key))), want = lesson.keys ? 14 : 26, from = best.length ? best : words;
  const shuffled = [...from].sort(() => r() - 0.5);
  for (let i = 0; i < want; i++) out.push(shuffled.length > i ? shuffled[i] : shuffled.length > 5 ? shuffled[i % shuffled.length] : group(fresh, old, 5));
  return out;
}
