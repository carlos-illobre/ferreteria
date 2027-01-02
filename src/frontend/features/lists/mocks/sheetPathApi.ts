// The mock backend of a sheet's path (ADR-0067 §7): what api.ts asks of it, answered in memory. It stands for the AI too: «Planilla
// nueva» (id «new») goes on with each answer, in the order of the approved drawings; the others stay as they are.
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { HttpError } from "@lib/http/HttpError";
import type {
  AnswerSheet,
  DecideSheet,
  SheetPath,
  UndoAnswer,
  UnfinishedSheet,
} from "@shared/lists/sheetPathTypes";
import { newSheetSteps, otherSheets } from "./sheetPaths";

type Step = keyof typeof newSheetSteps;
let step = (sessionValue.read("mock-step") ?? "processing") as Step;

// Where «Planilla nueva» is: a screen or a test that wants to see one step puts it there.
export const showNewSheet = (shown: Step): void => void goTo(shown);

// When «Planilla nueva» is imported by itself, once its last question was answered.
let importsAt = 0;
const secondsLeft = (): number => Math.max(0, Math.ceil((importsAt - Date.now()) / 1000));

const goTo = (next: Step): SheetPath => {
  if (next === "importing") importsAt = Date.now() + newSheetSteps.importing.step.seconds * 1000;
  return newSheetSteps[(step = next)];
};

const newSheet = (): SheetPath => {
  if (step !== "importing") return newSheetSteps[step];
  const seconds = secondsLeft();
  if (seconds === 0) return goTo("imported");
  return { ...newSheetSteps.importing, step: { kind: "importing", seconds } };
};
// A step asked for in the page's storage starts now.
goTo(step);

const gone = (): HttpError =>
  new HttpError({ kind: "loadFailed", status: 404, code: "sheet_not_found", message: "No such sheet." });

const pathOf = (sheetId: string): SheetPath => {
  const path = sheetId === "new" ? newSheet() : otherSheets.find((one) => one.sheetId === sheetId);
  if (!path) throw gone();
  return path;
};

// Each answer of «Planilla nueva» brings the next step.
const after: Partial<Record<string, Step>> = { supplier: "price", price: "vat", vat: "importing" };

export const getSheetPath: (sheetId: string, product?: number) => Promise<SheetPath> = async (sheetId) =>
  pathOf(sheetId);

export const answerSheet: (answer: AnswerSheet, key: string) => Promise<SheetPath> = async (said) => {
  const path = pathOf(said.sheetId);
  const next = after[said.questionId];
  if (said.sheetId === "new" && next && said.answer.kind !== "unknown") return goTo(next);
  if (said.answer.kind !== "unknown" || path.step.kind !== "question") return path;
  return { ...path, step: { ...path.step, question: { ...path.step.question, unknownBy: "Vos" } } };
};

export const decideSheet: (decision: DecideSheet, key: string) => Promise<SheetPath> = async (said) => {
  const path = pathOf(said.sheetId);
  if (said.decision === "redo") return { ...path, step: { kind: "processing", isFirstTime: false } };
  return { ...path, step: newSheetSteps.imported.step };
};

const movedOn = (): HttpError =>
  new HttpError({ kind: "loadFailed", status: 409, code: "sheet_moved_on", message: "It went on." });

// What was asked comes again; once imported, it is late.
export const undoAnswer: (undone: UndoAnswer, key: string) => Promise<SheetPath> = async (undone) => {
  const { undo } = pathOf(undone.sheetId);
  if (!undo || undo.id !== undone.answerId) throw movedOn();
  return goTo(undo.id as Step);
};

export const redoRecipe: (sheetId: string, key: string) => Promise<SheetPath> = async () =>
  goTo("processing");

// «Sin terminar» of Planillas, as drawings 1 and 7 have it: only for whoever asks for it (the visual tests, in the browser's storage of the page).
const processingSheet: UnfinishedSheet = {
  ...{ sheetId: "new", name: newSheetSteps.processing.file, file: newSheetSteps.processing.file },
  ...{ uploadedAt: "Hoy, 10:00", step: "processing" },
  ...{ text: "La estamos procesando.", next: "Avisamos cuando termine." },
};

const waitingSheets: UnfinishedSheet[] = [
  {
    ...{ sheetId: "unanswered", name: "Distribuidora Industrial del Oeste", file: newSheetSteps.price.file },
    ...{ uploadedAt: "Hoy, 10:00", step: "question" },
    text: "¿Cuál es el precio que pagamos nosotros? Ana Pérez no sabe.",
    next: "La puede contestar cualquiera que importe listas.",
  },
  {
    ...{ sheetId: "noKey", name: "Precios Bulonera Norte.xls", file: "Precios Bulonera Norte.xls" },
    ...{ uploadedAt: "Hoy, 09:30", step: "noKey" },
    text: "Falta la clave de la inteligencia artificial para aprender este formato.",
    next: "Quien administra las claves de servicios la puede cargar.",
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

// Its last answer was given: it is imported in a moment.
const importingSheet: UnfinishedSheet = {
  ...processingSheet,
  ...{ name: "Distribuidora Industrial del Oeste", step: "importing" },
  ...{ text: "Ya está contestada.", next: "Se importa sola en unos segundos." },
};

export const unfinishedSheets = (): UnfinishedSheet[] =>
  ({ processing: [processingSheet], waiting: waitingSheets, importing: [importingSheet, ...waitingSheets] })[
    sessionValue.read("mock-unfinished") ?? ""
  ] ?? [];

export const getUnanswered: () => Promise<number> = async () =>
  unfinishedSheets().filter(({ step }) => step === "question").length;
