// Everyday words by length. Short ones open the game, longer ones arrive with the levels.
const SHORT = 'sun map cup key red box fan pen hat run sky ice jam top win day fox net owl pie bus car dog egg fly gum hen ink jet kit leg mud nut oak pot rug sea toy van web zip book fish game hand kite lamp moon nest park rain ship tree wind bird cake door fire gate home king leaf milk note open play road salt time city blue cold deep farm gold hero idea jump kind lion many next path quiz rock star team unit view walk year zone bell coin dust echo flag glow hill iron joke lake mask neck oven pack ride sand tail wave yard'.split(' ');
const MEDIUM = 'apple bread chair dance eagle flame grape house juice knife lemon mango night ocean paper queen river smile table uncle voice water young zebra beach cloud dream earth field ghost heart image light magic north plant quick radio scene tiger under value world bright castle doctor engine flower garden hammer island jungle kitten ladder market needle orange pencil rabbit school ticket travel window yellow basket camera dinner family forest guitar helmet jacket letter mirror number planet pocket rocket season silver spider stream summer temple thunder winter bridge butter candle circle corner finger friend golden handle listen minute moment nature office people person picnic planes player powder puzzle ribbon safety secret signal simple sister spring square strong studio sudden'.split(' ');
const LONG = 'battery captain diamond evening feather gateway history journey kitchen library machine network package quality rainbow science teacher uniform village weather airport balance chapter culture display economy fashion general healthy imagine justice monster morning musical natural perfect picture pilot problem program protect railway respect sandwich shoulder skeleton sunlight tomorrow treasure umbrella vacation workshop absolute announce birthday building calendar chemical computer continue creative customer daughter delivery discover electric elephant festival football friendly generous hospital internet keyboard language location magazine midnight mountain notebook painting password platform practice question reaction remember research sentence solution strategy surprise together triangle universe vegetable adventure afternoon beautiful brilliant butterfly celebrate challenge character chocolate classroom committee community conductor dangerous education excellent explosion furniture important knowledge lightning newspaper orchestra passenger professor telephone wonderful'.split(' ');

export type Rng = () => number;
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A word for a difficulty between 0 (short) and 1 (long). */
export function pickWord(r: Rng, hard: number): string {
  const x = r(), long = Math.max(0, hard - 0.25) * 0.75, short = Math.max(0.05, 0.85 - hard * 1.2);
  const list = x < short ? SHORT : x < 1 - long ? MEDIUM : LONG;
  return list[Math.floor(r() * list.length)];
}

/** The same seed gives both players the same endless list of words. */
export class WordStream {
  private words: string[] = [];
  private r: Rng;
  constructor(seed: number, private hard: number) { this.r = rng(seed); }
  at(i: number): string {
    while (this.words.length <= i) {
      const w = pickWord(this.r, this.hard);
      if (!this.words.slice(-6).includes(w)) this.words.push(w);
    }
    return this.words[i];
  }
}
export const ALL_WORDS = [...SHORT, ...MEDIUM, ...LONG];
