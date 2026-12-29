// RF-VE-14, 1: how well a product's text (folded) matches the words typed: each is a whole word (0), the start of one (1)
// or inside one (2), at its best place, and the sum tells; without one of them it does not match (Infinity). A number
// ends where its digits end: «8mm» and «8"» are a whole 8, but a fraction or a decimal is one number, so «3/8» and «1,8»
// have no 8 of their own. Read by letter codes and not with a regular expression, which takes several times longer among
// 50.000 products (`time.search`).
import { pluralEnd, type TypedWord } from "./typedWord";

const codeOf = (letter: string): number => letter.charCodeAt(0);
const zero = codeOf("0");
const nine = codeOf("9");
const a = codeOf("a");
const z = codeOf("z");
const x = codeOf("x");
// Between digits, of one number: «3/8», «1,8», «1.8».
const slash = codeOf("/");
const comma = codeOf(",");
const dot = codeOf(".");

// Out of the text the code is NaN: none of them.
const isDigit = (code: number): boolean => code >= zero && code <= nine;
const isLetter = (code: number): boolean => code >= a && code <= z;
const isJoint = (code: number): boolean => code === slash || code === comma || code === dot;

// Before it: nothing, a mark or the «x» of a measure («100x8»); never a letter, a digit nor «3/».
const isStart = (text: string, at: number): boolean => {
  const before = text.charCodeAt(at - 1);
  if (isDigit(before)) return false;
  if (isLetter(before)) return before === x && isDigit(text.charCodeAt(at - 2));
  return !isJoint(before) || !isDigit(text.charCodeAt(at - 2));
};

const isNumberEnd = (text: string, end: number): boolean => {
  const after = text.charCodeAt(end);
  return !isDigit(after) && !(isJoint(after) && isDigit(text.charCodeAt(end + 1)));
};

const isWordEnd = (text: string, end: number): boolean => {
  const after = text.charCodeAt(end);
  return !isLetter(after) && !isDigit(after);
};

const isEnd = (text: string, at: number, end: number): boolean => {
  const last = text.charCodeAt(end - 1);
  if (isDigit(last)) return isNumberEnd(text, end);
  return !isLetter(last) || isWordEnd(text, end) || isWordEnd(text, pluralEnd(text, at, end));
};

const qualityAt = (text: string, word: string, at: number): number => {
  if (!isStart(text, at)) return 2;
  return isEnd(text, at, at + word.length) ? 0 : 1;
};

const qualityOf = (text: string, word: string): number => {
  let quality = Infinity;
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
    const here = qualityAt(text, word, at);
    if (here === 0) return 0;
    if (here < quality) quality = here;
  }
  return quality;
};

const typedQuality = (text: string, { word, singulars }: TypedWord): number => {
  const quality = qualityOf(text, word);
  return quality > 0 && singulars.length > 0 && singulars.some((singular) => qualityOf(text, singular) === 0)
    ? 0
    : quality;
};

export const matchQuality = (text: string, words: readonly TypedWord[]): number => {
  let quality = 0;
  for (const word of words) {
    quality += typedQuality(text, word);
    if (quality === Infinity) break;
  }
  return quality;
};

// Where a word matches best, to mark it.
export const bestPlace = (text: string, typed: TypedWord): { at: number; length: number } | null => {
  const [word = ""] = [typed.word, ...typed.singulars.filter((one) => qualityOf(text, one) === 0)].sort(
    (one, other) => qualityOf(text, one) - qualityOf(text, other),
  );
  const quality = qualityOf(text, word);
  let at = text.indexOf(word);
  while (at >= 0 && qualityAt(text, word, at) > quality) at = text.indexOf(word, at + 1);
  return at < 0 ? null : { at, length: word.length };
};

// RF-VE-14, 4: where the word typed first is, itself or its singular. Nothing typed: the same place for all.
export const firstPlace = (text: string, [first]: readonly TypedWord[]): number => {
  if (!first) return 0;
  const at = text.indexOf(first.word);
  return at < 0
    ? Math.min(...first.singulars.map((singular) => text.indexOf(singular)).filter((one) => one >= 0))
    : at;
};
