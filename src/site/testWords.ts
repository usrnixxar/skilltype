import { typing, type Layout } from '../express/keys';
import { ENGLISH } from './sentences';
import { WORDS, type Lang } from '../express/words';

export const LANGS_WITH_WORDS: Lang[] = ['en', 'hi', 'ur'];
const shuffle = <T,>(list: T[]) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** More text for the test: sentences in English, common words in Hindi and Urdu that this keyboard can type. */
export function wordsFor(lang: Lang, layout: Layout): string[] {
  if (lang === 'en') return shuffle(ENGLISH).slice(0, 2).join(' ').split(' ');
  return shuffle(WORDS[lang].flatMap(g => g.split(' ')).filter(w => typing(w, lang, layout))).slice(0, 50);
}
