// RF-VE-16: the words of the catalog that a written word may be, the best first: itself, one it is the beginning of, one the catalog
// cut short, or one a letter away.
import type { LikenessIndex } from "./likenessIndex";
import { likenessRules as rules } from "./likenessRules";
import { isOneLetterAway } from "./isOneLetterAway";
import type { LikenessWord } from "./readLikeness";

export interface WordMatch {
  word: string;
  quality: number;
  // Good enough to choose a product by it.
  isSure: boolean;
}

type Words = Pick<LikenessIndex<unknown>, "places" | "words" | "cutWords">;

// Where the ones that begin with it start.
const firstFrom = (words: string[], beginning: string): number => {
  let [from, to] = [0, words.length];
  while (from < to) {
    const middle = (from + to) >> 1;
    if ((words[middle] as string) < beginning) from = middle + 1;
    else to = middle;
  }
  return from;
};

const longer = (words: string[], beginning: string): string[] => {
  const found: string[] = [];
  for (let at = firstFrom(words, beginning); words[at]?.startsWith(beginning); at += 1)
    if (words[at] !== beginning) found.push(words[at] as string);
  return found;
};

// «silicona» for the catalog's «SILIC.».
const cutShort = (cutWords: ReadonlySet<string>, word: string): string[] =>
  Array.from({ length: word.length - rules.beginsFrom }, (_, more) =>
    word.slice(0, rules.beginsFrom + more),
  ).filter((beginning) => cutWords.has(beginning));

const asMatches = (words: string[], quality: number, isSure: boolean): WordMatch[] =>
  words.map((word) => ({ word, quality, isSure }));

// Cut on purpose, or no word of the catalog that does not end as one («cano» does).
const isShortened = ({ isCut, isWhole }: LikenessWord, isKnown: boolean): boolean =>
  isCut || (!isKnown && !isWhole);

const beginnings = (index: Words, written: LikenessWord): WordMatch[] => {
  const { word, isCut } = written;
  const found = word.length >= rules.beginsFrom - Number(isCut) ? longer(index.words, word) : [];
  return isShortened(written, index.places.has(word))
    ? asMatches(found, rules.begins, true)
    : asMatches(found, rules.maybeBegins, false);
};

const oneLetterAway = ({ words }: Words, word: string): WordMatch[] =>
  asMatches(
    words.filter((other) => isOneLetterAway(word, other)),
    rules.oneLetter,
    word.length >= rules.sureOneLetterFrom,
  );

export const wordMatches = (index: Words, written: LikenessWord): WordMatch[] => {
  const { word } = written;
  const isKnown = index.places.has(word);
  const whole = isKnown ? asMatches([word], rules.whole, true) : [];
  // «m8», «a300»: another letter or number is another thing.
  if (/\d/.test(word)) return whole;
  const found = [
    ...whole,
    ...asMatches(cutShort(index.cutWords, word), rules.begins, true),
    ...beginnings(index, written),
  ];
  // A word the catalog knows is that word, not a slip.
  return found.length || word.length < rules.oneLetterFrom ? found : oneLetterAway(index, word);
};
