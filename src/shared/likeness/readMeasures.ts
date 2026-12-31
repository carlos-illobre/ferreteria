// RF-VE-16: the measures of a text already folded, as tokens that can be compared however they were written: «8 x 50», «8x50» and «8×50»;
// 1/2", «1/2 pulgada» and «½»; «2,5 mm» and «2.5mm»; «20 m» and «20 mts». And the rest of the text.
export interface Measure {
  // The number as written: what is compared when one of the two has no unit («disco 115» is «115 mm»).
  written: number;
  // In its kind's smallest unit: «2 cm» is «20 mm».
  value: number;
  kind: MeasureKind | null;
  // «8 x 50»: the 50 goes after the 8, in that order.
  isJoined: boolean;
  // After an «x», joined to another or not: «(x 100)».
  isTimes: boolean;
  // «3M», written together: a brand, or three metres.
  isBrand: boolean;
}

type MeasureKind =
  | "degree"
  | "length"
  | "inch"
  | "weight"
  | "volume"
  | "watt"
  | "volt"
  | "ampere"
  | "leak"
  | "horse"
  | "count";

const units: [RegExp, MeasureKind, number][] = [
  [/^mm2?$/, "length", 1],
  [/^cm$/, "length", 10],
  [/^(mts?|metros?|m)$/, "length", 1000],
  [/^(pulgadas?|pulg|")$/, "inch", 1],
  [/^(kgs?|kilos?)$/, "weight", 1000],
  [/^(grs?|gramos?|g)$/, "weight", 1],
  [/^(lts?|litros?|l)$/, "volume", 1000],
  [/^(ml|cc)$/, "volume", 1],
  [/^(watts?|w)$/, "watt", 1],
  [/^(volts?|v)$/, "volt", 1],
  // What a differential breaker trips at: not its amperes.
  [/^ma$/, "leak", 1],
  [/^(amp|amper|amperes|a)$/, "ampere", 1],
  [/^hp$/, "horse", 1],
  [/^(unidades|unidad|unid|un|u|piezas?|pzas?|pares|par)$/, "count", 1],
  [/^(°|º|grados?)$/, "degree", 1],
];

// «.8» and «,8» are 0,8; not the 8 of «torn.8».
const numbers = String.raw`\d+[ .-]\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)*|(?<![^\s×(])[.,]\d+`;
const unitNames = units.map(([unit]) => unit.source.slice(1, -1)).join("|");
const measure = new RegExp(String.raw`(?<![a-z0-9])(${numbers})(?:\s*(${unitNames})\.?)?(?![a-z0-9])`, "g");
// The «x» between two numbers, or before one («x 100»), never the end of a word («box 8»).
const times =
  /(?<=^|[^a-z0-9]|\d\s*(?:"|mm2?|cm|mts?|m|pulg)?\s*)\s*(?:x|\*|×|(?<=\d\s+)por(?=\s))\s*(?=[.,]?\d)/g;
// «N° 120», «nro. 8», «#8».
export const numberSign = /(?:\bn(?:ro|um|umero|o)?\s*[°º.]*|#)\s*(?=[.,]?\d)/g;
const marks: [RegExp, string][] = [
  [/½/g, " 1/2"],
  [/¼/g, " 1/4"],
  [/¾/g, " 3/4"],
  [/²/g, "2"],
  [/[“”″]|''/g, '"'],
  // The number is what counts.
  [numberSign, " "],
  [times, " × "],
];

// «1.500» is a thousand and a half; «0.750» and «2.5» have decimals.
const plain = (text: string): number => {
  if (text.includes(",")) return Number.parseFloat(text.replaceAll(".", "").replace(",", "."));
  return Number.parseFloat(/^[1-9]\d{0,2}(\.\d{3})+$/.test(text) ? text.replaceAll(".", "") : text);
};

// «1 1/2», «1.1/2», «3/4».
const numberOf = (text: string): number => {
  if (!text.includes("/")) return plain(text);
  const [bottom, top, whole = 0] = text.split(/\D/).map(Number).reverse() as [number, number, number?];
  return whole + top / bottom;
};

type Place = Pick<Measure, "isJoined" | "isTimes">;

const measureOf = (found: RegExpExecArray, place: Place): Measure => {
  // Its number is always there; not its unit.
  const [said, number, unit] = found as unknown as [string, string, string | undefined];
  const written = numberOf(number);
  // A fraction alone is in inches.
  const named = unit ?? (number.includes("/") ? '"' : "");
  const [, kind, size] = units.find(([names]) => names.test(named)) ?? [null, null, 1];
  // To the thousandth: 2,54 cm and 25,4 mm are the same.
  const value = Math.round(written * size * 1000) / 1000;
  return { written, value, kind, ...place, isBrand: /^3m\.?$/.test(said) && !place.isTimes };
};

// The text with each measure said another way.
export const replaceMeasures = (folded: string, say: (one: Measure) => string): string => {
  // Most brands and many names: nothing to look for.
  if (!/[\d½¼¾]/.test(folded)) return folded;
  const text = marks.reduce((now, [from, to]) => now.replace(from, to), folded);
  let [said, end] = ["", 0];
  for (const found of text.matchAll(measure)) {
    const between = text.slice(end, found.index);
    const place = { isJoined: end > 0 && between.trim() === "×", isTimes: between.trim().endsWith("×") };
    said += `${between} ${say(measureOf(found, place))} `;
    end = found.index + found[0].length;
  }
  return said + text.slice(end);
};

// The rest of the text keeps a 0 where each one was: «a 90°» is not a letter A.
export const readMeasures = (folded: string): { measures: Measure[]; rest: string } => {
  const measures: Measure[] = [];
  const rest = replaceMeasures(folded, (one) => {
    measures.push(one);
    return "0";
  });
  return { measures, rest };
};
