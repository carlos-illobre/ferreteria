// RF-RS-33: an amount in Spanish words, as a receipt writes its net: «Un millón de pesos con 05/100».
const small = (
  "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis " +
  "diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis " +
  "veintisiete veintiocho veintinueve"
).split(" ");
const tens = "treinta cuarenta cincuenta sesenta setenta ochenta noventa".split(" ");
const hundreds =
  "ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos".split(
    " ",
  );

// Under 1.000 millones of pesos: more is not a salary, and would need other words.
const limit = 100_000_000_000;

const underHundred = (n: number): string => {
  if (n < 30) return String(small[n]);
  const ten = String(tens[Math.floor(n / 10) - 3]);
  return n % 10 === 0 ? ten : `${ten} y ${small[n % 10]}`;
};

const underThousand = (n: number): string => {
  if (n === 100) return "cien";
  if (n < 100) return underHundred(n);
  const hundred = String(hundreds[Math.floor(n / 100) - 1]);
  return n % 100 === 0 ? hundred : `${hundred} ${underHundred(n % 100)}`;
};

// Before a noun: «veintiún mil», «treinta y un pesos».
const beforeNoun = (words: string): string => words.replace(/veintiuno$/, "veintiún").replace(/uno$/, "un");

const millionsIn = (n: number): string => {
  if (n === 0) return "";
  return n === 1 ? "un millón" : `${beforeNoun(underThousand(n))} millones`;
};

const thousandsIn = (n: number): string => {
  if (n === 0) return "";
  return n === 1 ? "mil" : `${beforeNoun(underThousand(n))} mil`;
};

const pesosIn = (pesos: number): string => {
  if (pesos === 0) return "cero";
  const rest = pesos % 1000;
  return [
    millionsIn(Math.floor(pesos / 1_000_000)),
    thousandsIn(Math.floor(pesos / 1000) % 1000),
    rest === 0 ? "" : beforeNoun(underThousand(rest)),
  ]
    .filter(Boolean)
    .join(" ");
};

const nounOf = (pesos: number): string => {
  if (pesos === 1) return "peso";
  return pesos > 0 && pesos % 1_000_000 === 0 ? "de pesos" : "pesos";
};

export const amountInWords = (cents: number): string => {
  if (!Number.isSafeInteger(cents) || cents < 0 || cents >= limit)
    throw new RangeError(`${cents} cents has no words here`);
  const pesos = Math.floor(cents / 100);
  const words = `${pesosIn(pesos)} ${nounOf(pesos)} con ${String(cents % 100).padStart(2, "0")}/100`;
  return words.charAt(0).toUpperCase() + words.slice(1);
};
