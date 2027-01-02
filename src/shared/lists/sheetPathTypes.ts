// CU-04, RF-LP-02, RF-LP-20, RF-LP-21, ADR-0067 §7 §8: the path of a sheet that is not imported yet, as the screens see it: processing,
// what it asks, and how it ended. Nothing is confirmed apart: a little after the last answer, which may be taken back meanwhile, it is imported. The texts come
// written: the screen only places them. The prices of this path show with the eye closed too: without them nobody could answer.
//
//   GET  /api/lists/path/:sheetId?product=N   → SheetPath (product: «Ver otro producto», from 0)
//   GET  /api/lists/sheetView/:id             → the whole sheet, to point at a cell (SheetViewData, CU-27)
//   GET  /api/lists/unanswered                → Unanswered (the number of the menu)
//   POST /api/lists/answer                    AnswerSheet    → SheetPath
//   POST /api/lists/decide                    DecideSheet    → SheetPath
//   POST /api/lists/undoAnswer                UndoAnswer     → SheetPath («Deshacer»: what was asked comes again)
//   POST /api/lists/redoRecipe                SheetToRedo    → SheetPath (a new path, over the sheet in force)
//   POST /api/lists/discard                   { sheetId }    → ListsData
//   POST /api/lists/vat                       ChangeListVat  → ListsData (the IVA of the list in force, answered wrong)
//
// All of them with «Listas de precios» (lists.import). 404 sheet_not_found: it is gone. 409 sheet_moved_on: somebody else answered
// first (another question): ask for the path again. The event listSheetChanged says when to.
import type { InferOutput } from "valibot";
import type {
  answerSheetSchema,
  changeListVatSchema,
  decideSheetSchema,
  sheetToRedoSchema,
  undoAnswerSchema,
} from "./schemas";

export type AnswerSheet = InferOutput<typeof answerSheetSchema>;
export type ChangeListVat = InferOutput<typeof changeListVatSchema>;
export type DecideSheet = InferOutput<typeof decideSheetSchema>;
export type UndoAnswer = InferOutput<typeof undoAnswerSchema>;
export type SheetToRedo = InferOutput<typeof sheetToRedoSchema>;

// How many sheets wait for an answer of whoever may import.
export interface Unanswered {
  count: number;
}

export interface SheetPath {
  // The sheet's id: its row in Planillas, the same all along.
  sheetId: string;
  file: string;
  // null while nobody knows: «Planilla nueva».
  supplier: string | null;
  step: SheetStep;
  // «Deshacer» the last answer (or decision), until the list is imported: only for whoever gave it, and null for the others. «No sé» is
  // none. Too late, or with another answer since, it is 409 sheet_moved_on: ask for the path again.
  undo: LastAnswer | null;
}

export interface LastAnswer {
  // For undoAnswer.
  id: string;
  // What was said, as the option says it: «$ 9.337,50 (Columna «Gremio»)».
  text: string;
}

export type SheetStep =
  // queued: others go first; the screen says the same of both.
  | { kind: "queued" | "processing"; isFirstTime: boolean }
  | { kind: "question"; question: SheetQuestion }
  // Nothing is left to ask, and no price changed yet: it is imported by itself in those seconds (as of this answer: count them down
  // here), with this screen open or not. At 0 the event listSheetChanged says how it ended: imported, or another question if the list in
  // force changed meanwhile.
  | { kind: "importing"; seconds: number }
  | { kind: "older"; older: OlderSheet }
  // The AI's key is not loaded, and who can load it: it goes on by itself once it is. canUseReader: an old reader knows this format,
  // so «Importar con el lector de antes» can be offered (decide, «reader»).
  | { kind: "noKey"; who: string; canUseReader: boolean }
  // why: «Los precios están en una foto, no en celdas.»; advice: what the person can do.
  | { kind: "failed"; why: string; advice: string }
  | { kind: "imported"; result: SheetResult };

// A piece of the sheet, to see where the doubt is.
export interface SheetPiece {
  tab: string;
  // at: its place in the file, from 0, as sheetView gives it.
  columns: { at: number; title: string; isNumber: boolean }[];
  // The header's row number in the file; null: the piece is over it (a letterhead).
  head: number | null;
  rows: { row: number; cells: string[] }[];
  // The row it is about, and the columns in doubt (places in columns).
  onRow: number | null;
  marked: number[];
  // The ones of its row that may be the answer (places in columns): only those can be pointed at.
  pointable: number[];
}

export interface QuestionOption {
  id: string;
  // «$ 9.337,50», «Un tamaño más para vender».
  text: string;
  // «Columna «Gremio»»; null: nothing more to say.
  note: string | null;
  isMoney: boolean;
}

export interface SheetQuestion {
  id: string;
  // «Pregunta 2 de 3»; null when the next ones depend on the answer: it goes without a count.
  turn: { at: number; of: number } | null;
  // A list of a known format, with something odd: «Antes de importar».
  isBeforeImporting: boolean;
  ask: string;
  hint: string | null;
  // «Por qué preguntamos».
  why: string | null;
  // The answer before is not what the two readings of the sheet say: it is asked again, with another product.
  notice: string | null;
  // How many rows of the sheet this answer settles: «La respuesta vale para 12 filas».
  solves: number;
  // The product it is asked with, and whether there is another to see.
  product: { name: string; note: string } | null;
  hasAnotherProduct: boolean;
  // «Casi todos los precios bajan»: a few, before and now.
  changes: { name: string; before: string; now: string }[];
  options: QuestionOption[];
  // The right cell of the row can be pointed at in the sheet instead (answer, «cell»).
  canPoint: boolean;
  // «Ninguno de estos», «Es de otro», «Otra cosa»: it opens a short line to tell it; null: there is none. example: «Por ejemplo: …».
  other: { label: string; example: string } | null;
  // Beside «No sé»: «Si no sabés, le preguntamos a otra persona. …».
  unknownNote: string;
  // Who said «No sé» before, by name.
  unknownBy: string | null;
  piece: SheetPiece | null;
}

export interface OlderSheet {
  // The day each one says («15/10/2026») and its file; by: who uploaded the one in force.
  uploaded: { day: string; file: string };
  inForce: { day: string; by: string | null };
  // «Si importás la vieja, 1.960 productos de 3GE vuelven al precio de octubre.»
  note: string;
}

export interface ProductNamed {
  code: string;
  name: string;
}

export interface SheetResult {
  // «hoy, 10:04».
  when: string;
  productCount: number;
  newCount: number;
  up: { count: number; averagePercent: number | null };
  down: { count: number; averagePercent: number | null };
  sameCount: number;
  goneCount: number;
  unreadCount: number;
  // Why, with the numbers of their rows in the file, and how the sheet says it.
  unread: { title: string; note: string; tab: string; rows: number[] }[];
  // «Coinciden 8.204 de 8.204 celdas de datos»: the sheet rebuilt from what was saved, against the original.
  cellCount: number;
  // The ones that are no longer in the list, and the ones that stay with their price of before, «sin actualizar».
  gone: ProductNamed[];
  kept: ProductNamed[];
}

// Planillas: a sheet on its way, in «Sin terminar».
export interface UnfinishedSheet {
  sheetId: string;
  // The supplier, or the file while nobody knows whose it is.
  name: string;
  file: string;
  // «Hoy, 10:00».
  uploadedAt: string;
  step: SheetStep["kind"];
  // What it waits for, in words: the question and who said «No sé», why it could not be read.
  text: string;
  // Who can go on with it: «La puede contestar cualquiera que importe listas.»
  next: string;
}
