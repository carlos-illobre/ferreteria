// RF-VE-14, 1: how well a product's text (folded) matches the words typed: each is a whole word (0), the start of one (1)
// or inside one (2), at its best place, and the sum tells; without one of them it does not match (Infinity). A number
// ends where its digits end: «8mm» and «8"» are a whole 8, but a fraction or a decimal is one number, so «3/8» and «1,8»
// have no 8 of their own. Read by letter codes and not with a regular expression, which takes several times longer among
// 50.000 products (`time.search`).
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

const isEnd = (text: string, end: number): boolean => {
  const last = text.charCodeAt(end - 1);
  if (isDigit(last)) return isNumberEnd(text, end);
  const after = text.charCodeAt(end);
  return !isLetter(last) || !(isLetter(after) || isDigit(after));
};

const qualityOf = (text: string, word: string): number => {
  let quality = Infinity;
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
    const isAtStart = isStart(text, at);
    if (isAtStart && isEnd(text, at + word.length)) return 0;
    quality = Math.min(quality, isAtStart ? 1 : 2);
  }
  return quality;
};

export const matchQuality = (text: string, words: readonly string[]): number => {
  let quality = 0;
  for (const word of words) {
    quality += qualityOf(text, word);
    if (quality === Infinity) break;
  }
  return quality;
};
