// ADR-0067 §1: looks for a pattern in a text. It remembers from where each token already failed, so its cost is at most the
// tokens times the letters: no pattern nor cell can hang the server (RNF-30).
import { cellText } from "../cellText";
import { foldText } from "./foldText";
import { patternTokens, type Token } from "./pattern";

// Past this, a cell is no datum of a product.
const mostLetters = 500;

export interface PatternMatch {
  start: number;
  end: number;
  text: string;
  gaps: Map<string, string>;
}

interface Search {
  tokens: Token[];
  text: string;
  isWhole: boolean;
  failed: Set<number>;
  spans: [number, number][];
}

const inOrder = {
  number: /-?\d+(?:[.,]\d+)*/y,
  integer: /\d+/y,
  chain: /-?\d+(?:[.,]\d+)?(?: ?%? ?\+ ?\d+(?:[.,]\d+)?)*/y,
  date: /\d{1,4}[/.-]\d{1,2}(?:[/.-]\d{2,4})?/y,
  word: /[^ ]+/y,
  space: / */y,
};

const numeric = ["number", "integer", "chain", "date"];
const wild = ["any", "text", "words"];
const isWild = (token: Token | undefined): boolean => token !== undefined && wild.includes(token.type);
const isLetter = (char = ""): boolean => /\p{L}/u.test(char);
const isDigit = (char = ""): boolean => /\d/.test(char);
const isOfWord = (char = ""): boolean => /[\p{L}\d]/u.test(char);
const isInWord = (text: string, at: number): boolean => isOfWord(text[at - 1]) && isOfWord(text[at]);
const cutsWord = (text: string, at: number): boolean => isLetter(text[at - 1]) && isLetter(text[at]);

// Never a piece of a longer number, fraction or date: «1/2», «12,5», «120».
const cutsNumber = (text: string, at: number, end: number): boolean =>
  /\d[.,/]?$/.test(text.slice(Math.max(0, at - 2), at)) || /^[.,/]?\d/.test(text.slice(end, end + 2));

const literalEnd = ({ tokens, text }: Search, t: number, at: number): number => {
  const { text: literal } = tokens[t] as { text: string };
  const end = at + literal.length;
  const cuts = (next: Token | undefined, where: number): boolean => !isWild(next) && cutsWord(text, where);
  if (!text.startsWith(literal, at)) return -1;
  return cuts(tokens[t - 1], at) || cuts(tokens[t + 1], end) ? -1 : end;
};

const gapEnd = (text: string, type: keyof typeof inOrder, at: number): number => {
  const rule = inOrder[type];
  rule.lastIndex = at;
  if (!rule.test(text)) return -1;
  const end = rule.lastIndex;
  return numeric.includes(type) && cutsNumber(text, at, end) ? -1 : end;
};

// Where a token that is not wild ends, or -1.
const tokenEnd = (search: Search, t: number, at: number): number => {
  const { type } = search.tokens[t] as Token;
  return type === "literal"
    ? literalEnd(search, t, at)
    : gapEnd(search.text, type as keyof typeof inOrder, at);
};

// The last gap of a pattern takes all that is left (the words, until a digit).
const lastEnd = (type: Token["type"], text: string, at: number): number => {
  if (type === "words") return at + text.slice(at).split(/\d/, 1).join("").length;
  return type === "text" && at === text.length ? -1 : text.length;
};

const isEnd = ({ text, isWhole, tokens }: Search, at: number): boolean =>
  isWhole ? at === text.length : isWild(tokens.at(-1)) || !isInWord(text, at);

const keyOf = ({ text }: Search, t: number, at: number): number => t * (text.length + 1) + at;

// The words stop at a digit.
const isOver = (type: Token["type"], text: string, [at, end]: [number, number]): boolean =>
  type === "words" && end > at && isDigit(text[end - 1]);

// A gap of the middle takes as little as it can. From where it was already tried, it fails again.
const wildFrom = (search: Search, t: number, at: number): number => {
  const { type } = search.tokens[t] as Token;
  const { text, failed, spans } = search;
  const canEnd = (end: number): boolean =>
    end <= text.length && !isOver(type, text, [at, end]) && !failed.has(keyOf(search, t, end));
  for (let end = type === "text" ? at + 1 : at; canEnd(end); end += 1) {
    const done = endFrom(search, t + 1, end);
    spans[t] = [at, end];
    if (done >= 0) return done;
    failed.add(keyOf(search, t, end));
  }
  return -1;
};

const fixedFrom = (search: Search, t: number, at: number): number => {
  const { type } = search.tokens[t] as Token;
  const end = wild.includes(type) ? lastEnd(type, search.text, at) : tokenEnd(search, t, at);
  if (end < 0) return -1;
  search.spans[t] = [at, end];
  return endFrom(search, t + 1, end);
};

const tokenFrom = (search: Search, t: number, at: number): number => {
  const isMiddle = t < search.tokens.length - 1;
  if (isMiddle && isWild(search.tokens[t])) return wildFrom(search, t, at);
  const key = keyOf(search, t, at);
  const done = search.failed.has(key) ? -1 : fixedFrom(search, t, at);
  if (done < 0) search.failed.add(key);
  return done;
};

// Where the pattern ends if its token t starts at `at`, or -1.
function endFrom(search: Search, t: number, at: number): number {
  if (t < search.tokens.length) return tokenFrom(search, t, at);
  return isEnd(search, at) ? at : -1;
}

const gapsOf = ({ tokens, spans }: Search, original: string): Map<string, string> => {
  const gaps = new Map<string, string>();
  tokens.forEach((token, t) => {
    const [from, to] = spans[t] as [number, number];
    if ("name" in token && token.name !== undefined) gaps.set(token.name, original.slice(from, to).trim());
  });
  return gaps;
};

const matchAt = (search: Search, original: string, start: number): PatternMatch | null => {
  const cuts = !search.isWhole && !isWild(search.tokens[0]) && isInWord(search.text, start);
  const end = cuts ? -1 : endFrom(search, 0, start);
  if (end < 0) return null;
  return { start, end, text: original.slice(start, end).trim(), gaps: gapsOf(search, original) };
};

// Most cells do not have the pattern's words: nothing else is looked at.
const hasWords = ({ tokens, text }: Pick<Search, "tokens" | "text">): boolean =>
  tokens.every((token) => token.type !== "literal" || text.includes(token.text));

const firstMatch = (search: Search, original: string): PatternMatch | null => {
  const last = search.isWhole ? 0 : original.length;
  for (let start = 0; start <= last; start += 1) {
    const found = matchAt(search, original, start);
    if (found) return found;
  }
  return null;
};

// isWhole: the pattern must be all the text; if not, it is looked for anywhere, and never cuts a word nor a number.
export const matchPattern = (pattern: string, given: string, isWhole = false): PatternMatch | null => {
  const original = cellText(given).slice(0, mostLetters);
  const search = {
    tokens: patternTokens(pattern),
    text: foldText(original),
    isWhole,
    failed: new Set<number>(),
    spans: [],
  };
  return hasWords(search) ? firstMatch(search, original) : null;
};
