// The mock backend of a sheet's path (ADR-0067 §7): what api.ts asks of it, answered in memory. It stands for the AI too: «Planilla
// nueva» (id «new») goes on with each answer, in the order of the approved drawings; the others stay as they are.
import { HttpError } from "@lib/http/HttpError";
import type {
  AnswerSheet,
  CorrectSheet,
  DecideSheet,
  SampleRound,
  SheetPath,
  UnfinishedSheet,
} from "@shared/lists/sheetPathTypes";
import { newSheetSteps, otherSheets } from "./sheetPaths";

type Step = keyof typeof newSheetSteps;
let step: Step = "processing";

// Where «Planilla nueva» is: a screen or a test that wants to see one step puts it there.
export const showNewSheet = (shown: Step): void => void (step = shown);

const goTo = (next: Step): SheetPath => newSheetSteps[(step = next)];
const gone = (): HttpError =>
  new HttpError({ kind: "loadFailed", status: 404, code: "sheet_not_found", message: "No such sheet." });

const pathOf = (sheetId: string): SheetPath => {
  const path = sheetId === "new" ? newSheetSteps[step] : otherSheets.find((one) => one.sheetId === sheetId);
  if (!path) throw gone();
  return path;
};

// Each answer of «Planilla nueva» brings the next step.
const after: Partial<Record<string, Step>> = { supplier: "price", price: "vat", vat: "sample" };

export const getSheetPath: (sheetId: string, product?: number) => Promise<SheetPath> = async (sheetId) =>
  pathOf(sheetId);

export const answerSheet: (answer: AnswerSheet, key: string) => Promise<SheetPath> = async (said) => {
  const path = pathOf(said.sheetId);
  const next = after[said.questionId];
  if (said.sheetId === "new" && next && said.answer.kind !== "unknown") return goTo(next);
  if (said.answer.kind !== "unknown" || path.step.kind !== "question") return path;
  return { ...path, step: { ...path.step, question: { ...path.step.question, unknownBy: "Vos" } } };
};

export const correctSheet: (correction: CorrectSheet, key: string) => Promise<SheetPath> = async () =>
  goTo("corrected");
export const undoCorrection: (round: SampleRound, key: string) => Promise<SheetPath> = async () =>
  goTo("sample");
export const confirmSample: (round: SampleRound, key: string) => Promise<SheetPath> = async () =>
  goTo("imported");

export const decideSheet: (decision: DecideSheet, key: string) => Promise<SheetPath> = async (said) => {
  const path = pathOf(said.sheetId);
  if (said.decision === "redo") return { ...path, step: { kind: "processing", isFirstTime: false } };
  return said.decision === "import" ? { ...path, step: newSheetSteps.imported.step } : path;
};

export const redoRecipe: (sheetId: string, key: string) => Promise<SheetPath> = async () =>
  goTo("processing");

export const getUnanswered: () => Promise<number> = async () => 1;

// «Sin terminar» of Planillas, as drawing 7 has it: not in the lists' mock until its screen draws it.
export const unfinishedSheets: UnfinishedSheet[] = [
  {
    ...{ sheetId: "unanswered", name: "Distribuidora Industrial del Oeste", file: newSheetSteps.price.file },
    ...{ uploadedAt: "Hoy, 10:00", step: "question" },
    text: "«¿Cuál es el precio que pagamos nosotros?» Ana Pérez contestó «No sé».",
    next: "La puede contestar cualquiera que importe listas.",
  },
  {
    ...{ sheetId: "noKey", name: "Precios Bulonera Norte.xls", file: "Precios Bulonera Norte.xls" },
    ...{ uploadedAt: "Hoy, 09:30", step: "noKey" },
    text: "Sin la clave no podemos aprender a leer listas nuevas.",
    next: "La carga quien maneja el sistema, que ya tiene el aviso. Después sigue sola.",
  },
  {
    ...{
      sheetId: "failed",
      name: "Catálogo Sanitarios Paraná.xlsx",
      file: "Catálogo Sanitarios Paraná.xlsx",
    },
    ...{ uploadedAt: "Ayer, 18:10", step: "failed" },
    text: "Los precios están en una foto, no en celdas.",
    next: "Pedile al proveedor la lista en Excel y subila acá.",
  },
];
