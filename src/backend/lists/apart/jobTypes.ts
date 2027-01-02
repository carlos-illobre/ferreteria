// RNF-30 ADR-0067 §8: what the process apart gets to read and settle a sheet, and what it answers: plain data both ways. It knows
// neither the database nor anything of the application.
import type { ReadersCheck } from "../otherReader/checkReaders";
import type { OtherReading } from "../otherReader/otherReading";
import type { Recipe } from "../recipe/recipeTypes";
import type { UnreadRow } from "../recipe/runRecipe";
import type { LeftRow } from "../recipe/rowsLeft";
import type { Cause, Ruling } from "../settle/causeTypes";
import type { InForce } from "../settle/inForce";
import type { SettledSheet } from "../settle/settleSheet";
import type { CellPlace } from "../parsedList";
import type { Mark } from "../seen/shownNumbers";

// A recipe of the database, with what people said of its format.
export interface JobRecipe {
  // list_recipe.id; null: a draft, still being written.
  id: string | null;
  formatId: string;
  recipe: Recipe;
  // null: the supplier's old reader is the second reading.
  second: Recipe | null;
  rulings: Ruling[];
}

export interface SheetJobInput {
  fileName: string;
  recipes: JobRecipe[];
  // By the supplier's name.
  inForce: Record<string, InForce>;
  // What was said of this very sheet.
  rulings: Ruling[];
  // «Importar con el lector de antes»: no recipe, and a person said so.
  isByReader: boolean;
  // A format nobody confirmed yet.
  isDraft: boolean;
  // What the second program that opens the file says of it; null: only a trial of a recipe.
  other: OtherReading | null;
}

// A cell as a person sees it, to check what is saved against it.
export interface ShownCellAt extends CellPlace {
  text: string;
  marks: Mark[];
}

export interface ReadSheet extends Omit<SettledSheet, "causes"> {
  formatId: string;
  recipeId: string | null;
  supplier: string;
  // What is left to ask, in order; the first one is in asked.
  causeKinds: Cause["kind"][];
  secondBy: "recipe" | "reader" | null;
  // Whether the two programs that open the file say the same of it: only then it may be imported.
  readers: ReadersCheck;
  shown: ShownCellAt[];
  unread: Pick<UnreadRow, "sheet" | "row" | "reason">[];
  // The first rows nobody read.
  left: LeftRow[];
}

// What its file has, for whoever reviews one that can not go on (RF-AN-02).
export type SheetSizes = { name: string; rows: number }[];

export type SheetJobAnswer = { sizes: SheetSizes } & SheetOutcome;

export type SheetOutcome =
  // No recipe reads it; reader: an old one knows it. faults: why the draft does not.
  | { kind: "none"; reader: string | null; fault: string | null }
  | { kind: "two"; formatIds: string[] }
  // The supplier hid parts of it in a way that it can not be shown, so nothing of it can be checked.
  | { kind: "hidden" }
  | { kind: "read"; sheet: ReadSheet };
