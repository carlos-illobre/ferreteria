// RF-VE-21: a number as it is said, with its fraction, its decimals and its unit: «dos y medio», «tres cuartos de pulgada», «dos coma
// cinco milímetros», «una pulgada y media», «metro y medio». The words come folded.
import { oneOf, type Read, readCardinal, readWhole, wordAt } from "./numberWords";

export interface SpokenUnit {
  // As the lists write it most, and whole.
  short: string;
  long: string;
}

export interface Amount {
  whole: string | null;
  // «3/4».
  fraction: string | null;
  decimals: string | null;
  unit: SpokenUnit | null;
}

const unitNames: [RegExp, string, string][] = [
  [/^(milimetros?|mm)$/, "mm", "milímetros"],
  [/^(centimetros?|cm)$/, "cm", "centímetros"],
  [/^(metros?|mts?|m)$/, "m", "metros"],
  [/^(pulgadas?|pulg)$/, '"', "pulgadas"],
  [/^(kilos?|kilogramos?|kgs?)$/, "kg", "kilos"],
  [/^(gramos?|grs?|g)$/, "g", "gramos"],
  [/^(litros?|lts?|l)$/, "l", "litros"],
  [/^(mililitros?|ml)$/, "ml", "mililitros"],
  [/^cc$/, "cc", "cc"],
  [/^(wat|watts?|vatios?|w)$/, "w", "watts"],
  [/^(volts?|voltios?|v)$/, "v", "volts"],
  [/^(amper|amperes?|ampers|amperios?)$/, "a", "amper"],
  [/^(caballos?|hp)$/, "hp", "hp"],
  [/^(grados?|°)$/, "°", "grados"],
];

const unitAt = (words: readonly string[], at: number): Read<SpokenUnit> | null => {
  const [word, after] = [wordAt(words, at), wordAt(words, at + 1)];
  if (/^centimetros?$/.test(word) && /^cubicos?$/.test(after))
    return { value: { short: "cc", long: "cc" }, next: at + 2 };
  const found = unitNames.find(([names]) => names.test(word));
  if (!found) return null;
  // «Milímetros cuadrados»: the lists write «mm», with a ² or without it.
  const next = /^cuadrados?$/.test(after) ? at + 2 : at + 1;
  return { value: { short: found[1], long: found[2] }, next };
};

const bottoms: [RegExp, number][] = [
  [/^tercios?$/, 3],
  [/^cuartos?$/, 4],
  [/^octavos?$/, 8],
  [/^dieciseisavos?$/, 16],
  [/^treintaidosavos?$/, 32],
];

// «Cuartos», «dieciséis avos».
const readBottom = (words: readonly string[], at: number): Read<number> | null => {
  const named = bottoms.find(([names]) => names.test(wordAt(words, at)));
  if (named) return { value: named[1], next: at + 1 };
  const read = readCardinal(words, at);
  return read && /^avos?$/.test(wordAt(words, read.next)) ? { ...read, next: read.next + 1 } : null;
};

const readFraction = (words: readonly string[], at: number): Read<string> | null => {
  const word = wordAt(words, at);
  if (/^medi[oa]$/.test(word)) return { value: "1/2", next: at + 1 };
  if (/^\d+\/\d+$/.test(word)) return { value: word, next: at + 1 };
  const top = oneOf(word);
  const bottom = top ? readBottom(words, at + 1) : null;
  return bottom && { value: `${top}/${bottom.value}`, next: bottom.next };
};

// What goes with a whole number: «y medio», «y cuarto», «tres cuartos», «1/2»; without the «y», «medio» is another thing.
const readAdded = (words: readonly string[], at: number): Read<string> | null => {
  if (wordAt(words, at) !== "y") return /^medi/.test(wordAt(words, at)) ? null : readFraction(words, at);
  return wordAt(words, at + 1) === "cuarto" ? { value: "1/4", next: at + 2 } : readFraction(words, at + 1);
};

type Numbers = Omit<Amount, "unit">;
const noNumbers: Numbers = { whole: null, fraction: null, decimals: null };

// «1.500» is a thousand and a half, as the lists write it: «1500».
const withoutDots = (word: string): string =>
  /^[1-9]\d{0,2}(?:\.\d{3})+(?:,\d\d?)?$/.test(word) ? word.replaceAll(".", "") : word;

// «2,5», written by the dictation.
const written = /^(?:0[.,]\d{1,3}|\d+[.,]\d\d?)$/;

const withDecimals = (words: readonly string[], whole: Read<string>): Read<Numbers> | null => {
  if (!/^(coma|punto)$/.test(wordAt(words, whole.next))) return null;
  const decimals = readWhole(words, whole.next + 1);
  return (
    decimals && {
      value: { ...noNumbers, whole: whole.value, decimals: decimals.value },
      next: decimals.next,
    }
  );
};

const withFraction = (words: readonly string[], whole: Read<string>): Read<Numbers> => {
  const added = readAdded(words, whole.next);
  const value = { ...noNumbers, whole: whole.value, fraction: added && added.value };
  return { value, next: added ? added.next : whole.next };
};

// As the dictation wrote it: «2,5», «1.500».
const readWritten = (words: readonly string[], at: number): Read<Numbers> | null => {
  const said = wordAt(words, at);
  const word = withoutDots(said);
  if (!written.test(word) && word === said) return null;
  const [whole, decimals = null] = word.split(/[.,]/) as [string, string?];
  return { value: { ...noNumbers, whole, decimals }, next: at + 1 };
};

const readSaid = (words: readonly string[], at: number): Read<Numbers> | null => {
  const fraction = readFraction(words, at);
  if (fraction) return { value: { ...noNumbers, fraction: fraction.value }, next: fraction.next };
  const whole = readWhole(words, at);
  return whole && (withDecimals(words, whole) ?? withFraction(words, whole));
};

const readNumbers = (words: readonly string[], at: number): Read<Numbers> | null =>
  readWritten(words, at) ?? readSaid(words, at);

// «Pulgada y media», «metro y medio»: one of them.
const readBareUnit = (words: readonly string[], at: number): Read<Amount> | null => {
  const unit = unitAt(words, at);
  const added = unit && wordAt(words, unit.next) === "y" ? readAdded(words, unit.next) : null;
  return (
    unit &&
    added && {
      value: { whole: "1", fraction: added.value, decimals: null, unit: unit.value },
      next: added.next,
    }
  );
};

// «Un cuarto de pulgada».
const readUnitOf = (words: readonly string[], { value, next }: Read<Numbers>): Read<SpokenUnit> | null =>
  unitAt(words, value.fraction && wordAt(words, next) === "de" ? next + 1 : next);

// «Una pulgada y media».
const readHalfAfter = (words: readonly string[], { value, next }: Read<Amount>): Read<string> | null =>
  value.fraction || value.decimals || wordAt(words, next) !== "y" ? null : readAdded(words, next);

const withUnit = (words: readonly string[], numbers: Read<Numbers>): Read<Amount> => {
  const unit = readUnitOf(words, numbers);
  if (!unit) return { value: { ...numbers.value, unit: null }, next: numbers.next };
  const amount = { value: { ...numbers.value, unit: unit.value }, next: unit.next };
  const half = readHalfAfter(words, amount);
  return half ? { value: { ...amount.value, fraction: half.value }, next: half.next } : amount;
};

export const readAmount = (words: readonly string[], at: number): Read<Amount> | null => {
  const numbers = readNumbers(words, at);
  return numbers ? withUnit(words, numbers) : readBareUnit(words, at);
};
