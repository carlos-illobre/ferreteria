// RF-VE-21: what to search for what was said, as the lists write it: «tornillo de ocho por cincuenta» is «tornillo 8 x 50» and «seis
// pulgadas», 6". Every list writes in its own way, so there are several, the likeliest first: the finder uses the first one that finds
// something (or the very first one). Each word is searched apart (RF-VE-14): «8 x 50» finds «8x50» too, and «280 ml», «280ml».
import type { Amount } from "./readAmount";
import type { Code } from "./readCode";
import { isSilent, readSpoken, type Spoken, type SpokenPart } from "./readSpoken";

interface Writing {
  comma: "." | ",";
  // «2,5» where it would say «2 1/2», and the other way round.
  isOtherHalf: boolean;
  unit: "short" | "cut" | "long" | "none";
  // «M 8» where it would say «M8», and the other way round.
  isOtherCode: boolean;
  // Without what only joins.
  isBare: boolean;
}
const usual: Writing = { comma: ",", isOtherHalf: false, unit: "short", isOtherCode: false, isBare: false };

const hundredths = new Map([
  ["1/2", "5"],
  ["1/4", "25"],
  ["3/4", "75"],
]);
const inches = '"';

// In metres, litres or kilos one and a half is «1,5»; in inches, or without a unit, «1 1/2».
const isDecimal = ({ whole, unit }: Amount, { isOtherHalf }: Writing): boolean =>
  (whole !== null && unit !== null && unit.short !== inches) !== isOtherHalf;

const decimalsOf = (amount: Amount, writing: Writing): string | undefined =>
  isDecimal(amount, writing) ? hundredths.get(String(amount.fraction)) : undefined;

const numberText = (amount: Amount, writing: Writing): string => {
  const { whole, fraction } = amount;
  const decimals = amount.decimals ?? decimalsOf(amount, writing);
  return decimals
    ? `${whole ?? 0}${writing.comma}${decimals}`
    : [whole, fraction].filter((one) => one !== null).join(" ");
};

const inchesText = ({ fraction }: Amount): Record<Writing["unit"], string> => ({
  // A fraction is in inches, and many lists do not say so.
  short: fraction ? "" : inches,
  cut: " pulg",
  long: " pulgadas",
  none: "",
});

const unitText = (amount: Amount, kind: Writing["unit"]): string => {
  const { unit } = amount;
  if (!unit) return "";
  if (unit.short === inches) return inchesText(amount)[kind];
  const short = unit.short === "°" ? unit.short : ` ${unit.short}`;
  return { short, cut: short, long: ` ${unit.long}`, none: "" }[kind];
};

// One letter and its number go together («M8»); more letters, or the number, may be on their own («PVC 110»).
const codeText = ({ letters, digits }: Code, { isOtherCode }: Writing): string =>
  `${letters}${(letters.length === 1) !== isOtherCode ? "" : " "}${digits}`.trim();

const joining = new Set(["con", "para", "por", "en", "y", "a", "x"]);
const wordText = (text: string, { isBare }: Writing): string =>
  isBare && joining.has(text.toLowerCase()) ? "" : text;

const signs: Record<Writing["unit"], string> = { short: "Nº", cut: "N°", long: "número", none: "" };

const partText = (part: SpokenPart, writing: Writing): string => {
  if (part.kind === "amount") return numberText(part.amount, writing) + unitText(part.amount, writing.unit);
  if (part.kind === "code") return codeText(part.code, writing);
  if (part.kind === "sign") return signs[writing.unit];
  return wordText(part.kind === "times" ? "x" : part.text, writing);
};

const write = ({ parts }: Spoken, writing: Writing): string =>
  parts
    .map((part) => partText(part, writing))
    .filter(Boolean)
    .join(" ");

const numbers: Writing[] = [
  usual,
  { ...usual, comma: "." },
  { ...usual, isOtherHalf: true },
  { ...usual, isOtherHalf: true, comma: "." },
];
const writings: Writing[] = [
  ...numbers,
  { ...usual, unit: "cut" },
  { ...usual, unit: "long" },
  { ...usual, isOtherCode: true },
];
// When nothing else finds: the numbers without their unit, for «Disco 115».
const bare = numbers.map((writing): Writing => ({ ...writing, unit: "none", isBare: true }));

// «Lima media caña», where nothing is measured.
const asSaid = ({ said }: Spoken): string[] => [
  said.filter((word) => !isSilent(word)).join(" "),
  said.join(" "),
];

// said: the ways the dictation understood it, the likeliest first. Not all may be tried (firstFound): what was understood first, in
// every writing; the others as they would be written most; and then the rest.
export const spokenSearches = (said: readonly string[]): string[] => {
  const all = said.map(readSpoken);
  const inWritings = (one: Spoken, some: readonly Writing[]): string[] =>
    some.map((writing) => write(one, writing));
  const close = all.map((one) => [...inWritings(one, writings), ...asSaid(one)]);
  const loose = all.map((one) => inWritings(one, bare));
  const ordered = [
    ...close.slice(0, 1).flat(),
    ...close.slice(1).flatMap((ways) => ways.slice(0, 1)),
    ...loose.slice(0, 1).flat(),
    ...close.slice(1).flat(),
    ...loose.slice(1).flat(),
  ];
  return [...new Set(ordered)].filter(Boolean);
};
