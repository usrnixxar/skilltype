import { typing, type Layout } from '../express/keys';
import { WORDS, type Lang } from '../express/words';

export const LANGS_WITH_WORDS: Lang[] = ['en', 'hi', 'ur'];
// Written for this test. Simple sentences, with capital letters and punctuation like ordinary text.
const ENGLISH = [
  'The morning bus was late again, so Meera walked to school with her brother. They counted eleven cats on the way and gave a name to each of them.',
  'A good cook tastes the food before the salt goes in. A good typist reads the next word before the last one is finished. Both look slow, and both are early.',
  'Our town has one library, two cinemas and a river that nobody can swim in. On Sundays the boats carry fruit to the market, and the whole street smells of mangoes.',
  'Keep your wrists straight and your shoulders low. Let the fingers do the work. When a key feels far away, move the hand a little and come back to the home row.',
  'The old radio in the kitchen plays only one station. My grandfather says the songs were better in his time, but he still hums the new ones when he thinks we are asleep.',
  'Plants do not hurry, yet they are never late. Water them twice a week, turn the pot towards the window, and one day there is a leaf where there was nothing.',
  'Ravi wanted to fix his bicycle before the rain. He found the chain, lost the bolt, found the bolt, and lost the chain. Then it rained, and he made tea.',
  'When you read a long email, look for the question first. Most letters ask only one thing. Answer it in the first line, and the rest of your reply can be short.',
  'The night train has blue seats and very small windows. If you wake up before five, you can see the fields turn from black to silver, and then suddenly to green.',
  'Nobody remembers the first key they pressed. But somewhere between the slow letters and the quick ones, the keyboard disappears, and there is only the sentence.',
];
const shuffle = <T,>(list: T[]) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** More text for the test: sentences in English, common words in Hindi and Urdu that this keyboard can type. */
export function wordsFor(lang: Lang, layout: Layout): string[] {
  if (lang === 'en') return shuffle(ENGLISH).slice(0, 2).join(' ').split(' ');
  return shuffle(WORDS[lang].flatMap(g => g.split(' ')).filter(w => typing(w, lang, layout))).slice(0, 50);
}
