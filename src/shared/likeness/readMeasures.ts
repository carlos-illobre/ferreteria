// RF-VE-16: the measures of a text already folded, as tokens that can be compared however they were written: «8 x 50», «8x50» and «8×50»;
// 1/2", «1/2 pulgada» and «½»; «2,5 mm» and «2.5mm»; «20 m» and «20 mts». And the text without them.
export interface Measure {
  // The number as written: what is compared when one of the two has no unit («disco 115» is «115 mm»).
  written: number;
  // In its kind's smallest unit: «2 cm» is «20 mm».
  value: number;
  kind: MeasureKind | null;
  // «8 x 50»: the 50 goes after the 8, in that order.
  isJoined: boolean;
}

type MeasureKind = "length" | "inch" | "weight" | "volume" | "watt" | "volt" | "ampere" | "horse" | "count";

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
  [/^(amp|amper|amperes|a)$/, "ampere", 1],
  [/^hp$/, "horse", 1],
  [/^(unidades|unidad|unid|un|u)$/, "count", 1],
];

const numbers = String.raw`\d+[ .-]\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)*`;
const unitNames = units.map(([unit]) => unit.source.slice(1, -1)).join("|");
const measure = new RegExp(String.raw`(?<![a-z0-9])(${numbers})(?:\s*(${unitNames})\.?)?(?![a-z0-9])`, "g");
// The «x» between two numbers, or before one («x 100»), never the end of a word («box 8»).
const times =
  /(?<=^|[^a-z0-9]|\d\s*(?:"|mm2?|cm|mts?|m|pulg)?\s*)\s*(?:x|\*|×|(?<=\d\s+)por(?=\s))\s*(?=\d)/g;
const marks: [RegExp, string][] = [
  [/½/g, " 1/2"],
  [/¼/g, " 1/4"],
  [/¾/g, " 3/4"],
  [/²/g, "2"],
  [/[“”″]|''/g, '"'],
  // «N° 120», «nro. 8», «#8»: the number is what counts.
  [/(?:\bn(?:ro|um|umero|o)?\s*[°º.]*|#)\s*(?=\d)/g, " "],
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

const measureOf = (number: string, unit: string | undefined, isJoined: boolean): Measure => {
  const written = numberOf(number);
  // A fraction alone is in inches.
  const named = unit ?? (number.includes("/") ? '"' : "");
  const [, kind, size] = units.find(([names]) => names.test(named)) ?? [null, null, 1];
  // To the thousandth: 2,54 cm and 25,4 mm are the same.
  return { written, value: Math.round(written * size * 1000) / 1000, kind, isJoined };
};

export const readMeasures = (folded: string): { measures: Measure[]; rest: string } => {
  // Most brands and many names: nothing to look for.
  if (!/[\d½¼¾]/.test(folded)) return { measures: [], rest: folded };
  const text = marks.reduce((now, [from, to]) => now.replace(from, to), folded);
  const measures: Measure[] = [];
  let end = -1;
  for (const found of text.matchAll(measure)) {
    const isJoined = end >= 0 && text.slice(end, found.index).trim() === "×";
    measures.push(measureOf(found[1] as string, found[2], isJoined));
    end = found.index + found[0].length;
  }
  return { measures, rest: text.replace(measure, " ") };
};
