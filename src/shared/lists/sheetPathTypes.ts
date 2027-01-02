// CU-04, RF-LP-02, RF-LP-20, ADR-0067 §7: the path of a sheet nobody could read yet, as the screens see it: processing, what it asks,
// the five products to confirm, what differs from the old reader, and how it ended. The texts come written: the screen only places
// them. The prices of this path show with the eye closed too: without them nobody could answer.
//
//   GET  /api/lists/path/:sheetId?product=N   → SheetPath (product: «Ver otro producto», from 0)
//   GET  /api/lists/sheetView/:id             → the whole sheet, to point at a cell (SheetViewData, CU-27)
//   GET  /api/lists/unanswered                → Unanswered (the number of the menu)
//   POST /api/lists/answer                    AnswerSheet    → SheetPath
//   POST /api/lists/correct                   CorrectSheet   → SheetPath (the sample, with what changed)
//   POST /api/lists/undoCorrection            SampleRound    → SheetPath
//   POST /api/lists/confirmSample             SampleRound    → SheetPath
//   POST /api/lists/decide                    DecideSheet    → SheetPath
//   POST /api/lists/redoRecipe                SheetToRedo    → SheetPath (a new path, over the sheet in force)
//   POST /api/lists/discard                   { sheetId }    → ListsData
//
// All of them with «Listas de precios» (lists.import). 404 sheet_not_found: it is gone. 409 sheet_moved_on: somebody else answered or
// confirmed first (another question, another round): ask for the path again. The event listSheetChanged says when to.
import type { InferOutput } from "valibot";
import type {
  answerSheetSchema,
  correctSheetSchema,
  decideSheetSchema,
  sampleRoundSchema,
  sheetToRedoSchema,
} from "./schemas";
import type { SheetControl } from "./types";

export type AnswerSheet = InferOutput<typeof answerSheetSchema>;
export type CorrectSheet = InferOutput<typeof correctSheetSchema>;
export type SampleRound = InferOutput<typeof sampleRoundSchema>;
export type DecideSheet = InferOutput<typeof decideSheetSchema>;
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
}

export type SheetStep =
  // queued: others go first; the screen says the same of both.
  | { kind: "queued" | "processing"; isFirstTime: boolean }
  | { kind: "question"; question: SheetQuestion }
  | { kind: "sample"; sample: SheetSample }
  | { kind: "older"; older: OlderSheet }
  // ADR-0067 §6: the recipe and the old reader differ: nothing is imported until somebody decides.
  | { kind: "differences"; control: SheetControl }
  // The AI's key is not loaded: it goes on by itself once it is.
  | { kind: "noKey" }
  // why: «Los precios están en una foto, no en celdas.»; advice: what the person can do.
  | { kind: "failed"; why: string; advice: string }
  | { kind: "imported"; result: SheetResult };

// A piece of the sheet, to see where the doubt is.
export interface SheetPiece {
  tab: string;
  columns: { title: string; isNumber: boolean }[];
  // The header's row number in the file; null: the piece is over it (a letterhead).
  head: number | null;
  rows: { row: number; cells: string[] }[];
  // The row it is about, and the columns in doubt (places in columns).
  onRow: number | null;
  marked: number[];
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
  // The product it is asked with, and whether there is another to see.
  product: { name: string; note: string } | null;
  hasAnotherProduct: boolean;
  // «Casi todos los precios bajan»: a few, before and now.
  changes: { name: string; before: string; now: string }[];
  options: QuestionOption[];
  // «Ninguno de estos», «Es de otro», «Otra cosa»: it opens a short line to tell it; null: there is none. example: «Por ejemplo: …».
  other: { label: string; example: string } | null;
  // Beside «No sé»: «Si no sabés, le preguntamos a otra persona. …».
  unknownNote: string;
  // Who said «No sé» before, by name.
  unknownBy: string | null;
  piece: SheetPiece | null;
}

export type SampleDatum = "code" | "name" | "brand" | "price" | "vat" | "offer";

export interface SampleValue {
  // «$ 8.403,75»; null: the product has none («Sin marca», «Sin oferta»).
  text: string | null;
  // «hasta el 31/12».
  note: string | null;
  // What it said before the last correction; absent when it did not change.
  before?: string;
}

export interface SampleProduct {
  tab: string;
  // Its row in the file, from 1.
  row: number;
  data: Record<SampleDatum, SampleValue>;
  // The row as the sheet has it; isUsed: a datum comes from there.
  cells: { column: number; title: string; text: string; isUsed: boolean }[];
}

export interface SheetSample {
  // The reading shown: confirming or correcting another one is a 409.
  round: number;
  // «Son una muestra de los 1.284 de la lista».
  productCount: number;
  // «Precio sin IVA».
  priceLabel: string;
  products: SampleProduct[];
  // The last correction: its question, what it did in the whole list, and the way back («Volver a «Gremio»»); null: none yet.
  correction: { ask: string; note: string; back: string } | null;
}

export interface OlderSheet {
  // The day each one says («15/10/2026») and its file; by: who uploaded the one in force.
  uploaded: { day: string; file: string };
  inForce: { day: string; by: string | null };
  // «Si importás la vieja, 1.960 productos de 3GE vuelven al precio de octubre.»
  note: string;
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
  control: SheetControl | null;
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
