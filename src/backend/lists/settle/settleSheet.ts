// RF-LP-20 RF-LP-21 RF-LP-22 ADR-0067 §8: a sheet read twice, against the one seen and the list in force: the products that are sure,
// the ones that stay as they were, and every doubt left, each one a question. Nothing is imported while there is one.
import type { SheetBook } from "@backend/app/readBook";
import { importRules } from "../importRules";
import type { ParsedList } from "../parsedList";
import { askCause } from "../question/askCause";
import type { AskedCause } from "../question/askedCause";
import type { RecipeReading } from "../recipe/runRecipe";
import type { SeenBook } from "../seen/seenBook";
import type { Cause, Product, Ruling } from "./causeTypes";
import { jumpCauses, packCauses, placeCauses, rateCauses } from "./changeCauses";
import { differenceCauses, type SecondList } from "./differenceCauses";
import type { InForce, InForceProduct } from "./inForce";
import { firstPriceCauses } from "./firstPrices";
import { nameCauses, recodedCauses, type Recoded } from "./identityCauses";
import { offerCauses } from "./offerCauses";
import { listDay } from "../recipe/listDay";
import { daysIn, looseTexts } from "./looseTexts";
import { leftCauses } from "./leftCauses";
import { goneProducts, listCauses } from "./listCauses";
import { newFormatCauses } from "./newFormat";
import { enterProducts, oddCauses, readingFaults, unseenCauses, zeroCauses } from "./rowCauses";
import { sameCodes } from "./sameCodes";
import type { Settling } from "./settling";
import { markCauses } from "./termCauses";

export interface SheetToSettle {
  book: SheetBook;
  reading: RecipeReading;
  seen: SeenBook;
  // null: there is none; nothing is imported without it.
  second: SecondList | null;
  inForce: InForce | null;
  others: Record<string, InForce>;
  rulings: Ruling[];
  isNewFormat: boolean;
  // In the name of its file; null: none.
  day: string | null;
}

export type SettledState =
  // Every doubt is answered: it can be imported.
  | "sure"
  // causes has the questions.
  | "asks"
  // A person said something the recipe does not read, or there is no second reading: it has to be written again.
  | "redo"
  // A person said that it is not the whole list, or not the new one.
  | "refused"
  // Too many causes, or rows nobody can separate.
  | "notUnderstood";

export interface SettledSheet {
  state: SettledState;
  causes: Cause[];
  products: Product[];
  // Codes of the products that stay with their price of before.
  kept: string[];
  // The ones of before that came with another code: they keep their stock.
  recoded: Recoded[];
  // New ones a person said not to load.
  leftOut: Product[];
  gone: InForceProduct[];
  isWithVat: boolean | null;
  // How many cells of the sheet were rebuilt and compared, and how many data of the two readings differed.
  cellCount: number;
  differenceCount: number;
  facts: string[];
  // What the sheet says outside its products and titles, to know what is new the next month.
  looseTexts: string[];
  // The first cause, as a question.
  asked: AskedCause | null;
}

const codesOf = (products: { code: string }[]): string[] => products.map(({ code }) => code);

const withCodesOf = (list: ParsedList, second: ParsedList): ParsedList => {
  const same = sameCodes(codesOf(second.products), codesOf(list.products));
  return { ...second, products: second.products.map((one) => ({ ...one, code: same(one.code) })) };
};

const settlingOf = ({ book, reading, seen, inForce, others, rulings }: SheetToSettle): Settling => {
  const before = inForce?.products ?? [];
  const found = [...reading.list.products, ...reading.unread.flatMap(({ product }) => product ?? [])];
  const same = sameCodes(codesOf(before), codesOf(found));
  return {
    ...{ book, reading, seen, inForce, others, rulings, causes: [], loose: [], listDay: null },
    before: new Map(before.map((one) => [same(one.code), { ...one, code: same(one.code) }])),
    ...{
      products: new Map(),
      kept: new Set(),
      leftOut: [],
      unsure: new Set(),
      settled: new Map(),
      waiting: new Set(),
    },
  };
};

// The last day its texts say, if they say any.
const dayOf = ({ loose }: Settling): string | null =>
  daysIn(loose)
    .flatMap((text) => listDay(text) ?? [])
    .sort()
    .at(-1) ?? null;

const readTexts = (settling: Settling, day: string | null): void => {
  settling.loose = looseTexts(settling);
  settling.listDay = day ?? dayOf(settling);
};

const askingOf = (causes: Cause[]): SettledState => {
  const isLost = causes.some(({ kind }) => kind === "lost");
  if (isLost || causes.length > importRules.mostCauses) return "notUnderstood";
  return causes.length ? "asks" : "sure";
};

const stateOf = ({ causes, rulings }: Settling, hasSecond: boolean, facts: string[]): SettledState => {
  const isSaid = (kind: "redo" | "refuse"): boolean => rulings.some(({ choice }) => choice.kind === kind);
  if ([!hasSecond, facts.length > 0, isSaid("redo")].includes(true)) return "redo";
  return isSaid("refuse") ? "refused" : askingOf(causes);
};

const vatSaid = ({ rulings }: Settling): boolean | null => {
  const said = rulings.findLast(({ kind }) => kind === "vat")?.choice;
  return said?.kind === "vat" ? said.isWithVat : null;
};

const settleRows = (settling: Settling, second: SecondList | null): [number, number] => {
  leftCauses(settling);
  readingFaults(settling);
  zeroCauses(settling);
  nameCauses(settling);
  oddCauses(settling);
  markCauses(settling);
  const cellCount = unseenCauses(settling);
  const differenceCount = second ? differenceCauses(settling, second) : 0;
  firstPriceCauses(settling);
  placeCauses(settling);
  jumpCauses(settling);
  rateCauses(settling);
  packCauses(settling);
  offerCauses(settling);
  return [cellCount, differenceCount];
};

const secondOf = ({ second, reading: { list } }: SheetToSettle): SecondList | null =>
  second && { ...second, list: withCodesOf(list, second.list) };

const firstAsked = (settling: Settling): AskedCause | null => {
  const [first] = settling.causes;
  return first ? askCause(settling, first) : null;
};

export const settleSheet = (sheet: SheetToSettle): SettledSheet => {
  const settling = settlingOf(sheet);
  const { list } = sheet.reading;
  const second = secondOf(sheet);
  const said = [list.isWithVat, ...(second ? [second.list.isWithVat] : [])];
  readTexts(settling, sheet.day);
  enterProducts(settling);
  const recoded = recodedCauses(settling);
  const asked = sheet.isNewFormat ? newFormatCauses(settling, said) : { facts: [], isWithVat: null };
  const [cellCount, differenceCount] = settleRows(settling, second);
  listCauses(settling, sheet.isNewFormat ? [] : said);
  return {
    asked: firstAsked(settling),
    ...{ state: stateOf(settling, second !== null, asked.facts), facts: asked.facts },
    ...{ causes: settling.causes, products: [...settling.products.values()], kept: [...settling.kept] },
    ...{ recoded, leftOut: settling.leftOut, gone: goneProducts(settling) },
    isWithVat: [asked.isWithVat, vatSaid(settling), list.isWithVat].find((one) => one !== null) ?? null,
    ...{ cellCount, differenceCount, looseTexts: settling.loose.map(({ text }) => text) },
  };
};
