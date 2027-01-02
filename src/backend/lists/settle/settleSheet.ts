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
import { jumpCauses, placeCauses } from "./changeCauses";
import { differenceCauses, type SecondList } from "./differenceCauses";
import type { InForce, InForceProduct } from "./inForce";
import { leftCauses } from "./leftCauses";
import { goneProducts, listCauses } from "./listCauses";
import { newFormatCauses } from "./newFormat";
import { enterProducts, oddCauses, readingFaults, unseenCauses } from "./rowCauses";
import { sameCodes } from "./sameCodes";
import type { Settling } from "./settling";

export interface SheetToSettle {
  book: SheetBook;
  reading: RecipeReading;
  seen: SeenBook;
  // null: there is none; nothing is imported without it.
  second: SecondList | null;
  inForce: InForce | null;
  rulings: Ruling[];
  isNewFormat: boolean;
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
  gone: InForceProduct[];
  isWithVat: boolean | null;
  // How many cells of the sheet were rebuilt and compared, and how many data of the two readings differed.
  cellCount: number;
  differenceCount: number;
  facts: string[];
  // The first cause, as a question.
  asked: AskedCause | null;
}

const codesOf = (products: { code: string }[]): string[] => products.map(({ code }) => code);

const withCodesOf = (list: ParsedList, second: ParsedList): ParsedList => {
  const same = sameCodes(codesOf(second.products), codesOf(list.products));
  return { ...second, products: second.products.map((one) => ({ ...one, code: same(one.code) })) };
};

const settlingOf = ({ book, reading, seen, inForce, rulings }: SheetToSettle): Settling => {
  const before = inForce?.products ?? [];
  const found = [...reading.list.products, ...reading.unread.flatMap(({ product }) => product ?? [])];
  const same = sameCodes(codesOf(before), codesOf(found));
  return {
    ...{ book, reading, seen, inForce, rulings, causes: [] },
    before: new Map(before.map((one) => [same(one.code), { ...one, code: same(one.code) }])),
    ...{ products: new Map(), kept: new Set(), unsure: new Set(), settled: new Map(), waiting: new Set() },
  };
};

const stateOf = ({ causes, rulings }: Settling, hasSecond: boolean, facts: string[]): SettledState => {
  const isSaid = (kind: "redo" | "refuse"): boolean => rulings.some(({ choice }) => choice.kind === kind);
  if (!hasSecond || facts.length || isSaid("redo")) return "redo";
  if (isSaid("refuse")) return "refused";
  const isLost = causes.some(({ kind }) => kind === "lost");
  if (isLost || causes.length > importRules.mostCauses) return "notUnderstood";
  return causes.length ? "asks" : "sure";
};

const vatSaid = ({ rulings }: Settling): boolean | null => {
  const said = rulings.findLast(({ kind }) => kind === "vat")?.choice;
  return said?.kind === "vat" ? said.isWithVat : null;
};

const settleRows = (settling: Settling, second: SecondList | null): [number, number] => {
  leftCauses(settling);
  readingFaults(settling);
  oddCauses(settling);
  const cellCount = unseenCauses(settling);
  const differenceCount = second ? differenceCauses(settling, second) : 0;
  placeCauses(settling);
  jumpCauses(settling);
  return [cellCount, differenceCount];
};

export const settleSheet = (sheet: SheetToSettle): SettledSheet => {
  const settling = settlingOf(sheet);
  const { list } = sheet.reading;
  const second = sheet.second && { ...sheet.second, list: withCodesOf(list, sheet.second.list) };
  const said = [list.isWithVat, second?.list.isWithVat ?? null];
  enterProducts(settling);
  const asked = sheet.isNewFormat ? newFormatCauses(settling, said) : { facts: [], isWithVat: null };
  const [cellCount, differenceCount] = settleRows(settling, second);
  listCauses(settling, sheet.isNewFormat ? [] : said);
  const [first] = settling.causes;
  return {
    asked: first ? askCause(settling, first) : null,
    ...{ state: stateOf(settling, second !== null, asked.facts), facts: asked.facts },
    ...{ causes: settling.causes, products: [...settling.products.values()], kept: [...settling.kept] },
    gone: goneProducts(settling),
    isWithVat: asked.isWithVat ?? vatSaid(settling) ?? list.isWithVat,
    ...{ cellCount, differenceCount },
  };
};
