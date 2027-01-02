// RF-VE-19: the numbers as they are said, in words («doscientos ochenta», «treinta y cinco», «uno uno cinco») or as the dictation already
// wrote them («280»). The words come folded.
export interface Read<T> {
  value: T;
  // Where what comes after it is.
  next: number;
}

// Past the end, nothing.
export const wordAt = (words: readonly string[], at: number): string => words[at] ?? "";

// Each one's place is its number.
const firsts =
  "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve";
const ones = new Map<string, number>([
  ...firsts.split(" ").map((word, at): [string, number] => [word, at]),
  ["un", 1],
  ["una", 1],
  ["veintiun", 21],
  ["veintiuna", 21],
]);
const tens = new Map(
  "treinta cuarenta cincuenta sesenta setenta ochenta noventa"
    .split(" ")
    .map((word, at) => [word, (at + 3) * 10]),
);
const hundreds = new Map([
  ["cien", 100],
  ..."ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos"
    .split(" ")
    .map((word, at): [string, number] => [word, (at + 1) * 100]),
]);

export const oneOf = (word: string): number | undefined =>
  /^\d\d?$/.test(word) ? Number(word) : ones.get(word);

// From one to nine; 0: another thing.
const unitOf = (word: string): number => {
  const one = ones.get(word) ?? 0;
  return one < 10 ? one : 0;
};

const belowHundred = (words: readonly string[], at: number): Read<number> | null => {
  const one = ones.get(wordAt(words, at));
  if (one !== undefined) return { value: one, next: at + 1 };
  const ten = tens.get(wordAt(words, at));
  if (ten === undefined) return null;
  const unit = wordAt(words, at + 1) === "y" ? unitOf(wordAt(words, at + 2)) : 0;
  return unit ? { value: ten + unit, next: at + 3 } : { value: ten, next: at + 1 };
};

const belowThousand = (words: readonly string[], at: number): Read<number> | null => {
  // «Doscientas» too.
  const hundred = hundreds.get(wordAt(words, at).replace(/as$/, "os"));
  if (hundred === undefined) return belowHundred(words, at);
  const rest = belowHundred(words, at + 1) ?? { value: 0, next: at + 1 };
  return { value: hundred + rest.value, next: rest.next };
};

export const readCardinal = (words: readonly string[], at: number): Read<number> | null => {
  const first = belowThousand(words, at);
  // «Mil», alone, is one.
  const thousands = first ?? { value: 1, next: at };
  if (wordAt(words, thousands.next) !== "mil") return first;
  const rest = belowThousand(words, thousands.next + 1) ?? { value: 0, next: thousands.next + 1 };
  return { value: thousands.value * 1000 + rest.value, next: rest.next };
};

// A code said digit by digit: «uno uno cinco», «cero ocho».
const digitByDigit = (words: readonly string[], at: number): string => {
  const digit = ones.get(wordAt(words, at));
  return digit === undefined || digit > 9 ? "" : `${digit}${digitByDigit(words, at + 1)}`;
};

// As digits, with the zeros it was said with.
export const readWhole = (words: readonly string[], at: number): Read<string> | null => {
  const word = wordAt(words, at);
  if (/^\d+$/.test(word)) return { value: word, next: at + 1 };
  const digits = digitByDigit(words, at);
  if (/^(0\d+|\d{3,})$/.test(digits)) return { value: digits, next: at + digits.length };
  const read = readCardinal(words, at);
  return read && { value: String(read.value), next: read.next };
};
