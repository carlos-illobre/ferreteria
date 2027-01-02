// RF-LP-21 ADR-0067 §8: why a list that could be read is not imported yet, and what a person said of it. Each cause is one question,
// whatever the rows it has; an answer picks a cell of the sheet, one of the readings, or leaves the product as it was: it never
// writes a value.
import type { ParsedList, ProductDatum } from "../parsedList";

export type Product = ParsedList["products"][number];

export type CauseKind =
  // Of the whole sheet.
  | (
      | "lost"
      | "currency"
      | "sheet"
      | "columns"
      | "titles"
      | "rows"
      | "note"
      | "vat"
      | "gone"
      | "down"
      | "recoded"
    )
  // Always asked of a new format, whatever the readings say.
  | ("newPrice" | "newVat" | "newPack")
  // Of some products.
  | ("fault" | "repeated" | "odd" | "unseen" | "difference" | "slide" | "jump" | "mark" | "renamed");

// A row it is about. beforeE4: its price in force; nowE4: the one read; secondE4: the other reading's.
export interface CauseCase {
  tab: string;
  row: number | null;
  // What the row says, without what changes each month: the same row next month is the same one.
  rowKey: string;
  code: string | null;
  name: string;
  beforeE4: number | null;
  nowE4: number | null;
  // The datum as each reading has it, in words: only of a difference.
  first?: string;
  second?: string;
}

export interface Cause {
  key: string;
  kind: CauseKind;
  datum: ProductDatum | "product" | null;
  // Why, in words.
  reason: string;
  cases: CauseCase[];
  // The answer before is not what the two readings say: it is asked again, with another product.
  isAgain?: true;
  // The columns or the sheets it is about.
  titles: string[];
}

export type Choice =
  // The value of that cell of each row: by its title, or by its place if it has none.
  | { kind: "cell"; title: string | null; column: number }
  // As the first reading has it, or the second one; of a repeated code, its first or its second row.
  | { kind: "first" | "second" }
  // The product does not have that datum.
  | { kind: "none" }
  // It stays with its price of before.
  | { kind: "leave" }
  // It is no product; that column, sheet or note is not needed.
  | { kind: "notNeeded" }
  // It is so: those products are gone, the prices did go down.
  | { kind: "yes" }
  // It is needed: the recipe has to be written again.
  | { kind: "redo" }
  // It is not the whole list, or not the new one: the one in force stays.
  | { kind: "refuse" }
  | { kind: "vat"; isWithVat: boolean }
  // Of how many the price is.
  | { kind: "per"; of: "unit" | "pack" };

// An answer, kept with the sheet and, what goes on being true the next month, with the recipe.
export interface Ruling {
  key: string;
  kind: CauseKind;
  choice: Choice;
  rowKeys: string[];
  titles: string[];
  // The question and the answer, in words; who, when and over which row.
  asked: string;
  answered: string;
  userId: string | null;
  at: string;
  place: { tab: string; row: number | null } | null;
}

// The ones that come from comparing with the list in force.
const comparing = new Set<CauseKind>(["vat", "gone", "down", "slide", "jump", "recoded", "renamed"]);
export const isComparing = (kind: CauseKind): boolean => comparing.has(kind);

// What the next month's sheet does not ask again: the same column, sheet or row, which is not needed. Of a product nothing is: a value that
// can not be read, or two readings that differ, are another doubt each time.
const byWhat = new Set<CauseKind>(["currency", "sheet", "columns", "titles", "rows", "note"]);

export const isRemembered = ({ kind, choice }: Ruling): boolean =>
  byWhat.has(kind) && choice.kind === "notNeeded";
