// CU-04 RF-LP-02 RF-LP-21 ADR-0067 §7: what is kept of a sheet that is not imported yet: what was done and said so far (PathWork) and the
// step the screens see (ShownStep).
import type { Selectable } from "kysely";
import type { StartContext } from "@backend/app/featureModules";
import type { Database } from "@backend/db/schema";
import type { SheetWithFile } from "@backend/db/tables/lists";
import type { SheetStep } from "@shared/lists/sheetPathTypes";
import type { SheetSizes } from "../apart/jobTypes";
import type { AskedCause } from "../question/askedCause";
import type { Recipe } from "../recipe/recipeTypes";
import type { Telling } from "../recipeStore";
import type { Ruling } from "../settle/causeTypes";
import type { WriterDoubt } from "../writer/writerAnswer";

export interface Draft {
  recipe: Recipe;
  second: Recipe;
  model: string;
}

// before, shown: what there was when it was said, to go back to.
export interface LastSaid {
  id: string;
  text: string;
  userId: string;
  before: PathWork;
  shown: ShownStep;
}

export interface PathWork {
  // What was said of this sheet, and what was told to whoever writes the recipe.
  rulings: Ruling[];
  told: Telling[];
  // The recipes being tried; null: none yet, or its format has one.
  draft: Draft | null;
  // «Rehacer la receta»: the format whose recipe is written again; null: a new one, or the recipe it has.
  redoOf: string | null;
  // Whose list a person said it is.
  supplier: string | null;
  // Whose its recipe says it is.
  readAs: string | null;
  // What the AI could not know, still to ask.
  doubts: WriterDoubt[];
  // The import in force when a person said yes to this older one: it is only for that one. Null: nobody did.
  olderSureOf: string | null;
  // The import in force when it was last read: another one, and what was said comparing with it is asked again.
  against: string | null;
  isByReader: boolean;
  // Answers asked to the AI for it, and why the last recipe does not do.
  calls: number;
  fault: string | null;
  // What its file has, and the formats it may be of when there are two.
  sizes: SheetSizes;
  twoFormats: string[];
  // The second program could not open it: the next start tries again, it may have it by then.
  isUnopened: boolean;
  // The last answer or decision, while it may be taken back; and when the list is imported, once nothing is left to ask.
  last: LastSaid | null;
  importsAt: string | null;
  // Who said «No sé» to the question it has.
  unknownBy: string | null;
}

export const newWork = (): PathWork => ({
  ...{ rulings: [], told: [], draft: null, redoOf: null, supplier: null, readAs: null, doubts: [] },
  ...{
    olderSureOf: null,
    against: null,
    isByReader: false,
    isUnopened: false,
    calls: 0,
    fault: null,
    unknownBy: null,
    last: null,
    importsAt: null,
    sizes: [],
    twoFormats: [],
  },
});

// Of a question, who asks it: a cause of the sheet, the AI, or the path itself, whose list it is.
export type Asking = "cause" | "doubt" | "supplier";

export type ShownStep =
  | Exclude<SheetStep, { kind: "question" | "importing" }>
  | { kind: "importing"; at: string }
  | { kind: "question"; by: Asking; asked: AskedCause; turn: { at: number; of: number } | null };

export type SheetRow = Selectable<Database["supplier_sheet"]> & SheetWithFile;

export interface PathRun extends StartContext {
  sheet: SheetRow;
  work: PathWork;
  // null: nobody, at start or in the background.
  userId: string | null;
}
