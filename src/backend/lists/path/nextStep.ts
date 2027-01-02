// CU-04 RF-LP-02 RF-LP-20 RF-LP-21 ADR-0067 §7 §8: where a sheet goes on: it is read again with all that was said so far, and it is
// imported, asks something, waits for its recipe to be written or fails. The prices in force change only at the end.
import { writerInUse } from "@backend/reading/writerInUse";
import type { ReadSheet, SheetJobAnswer } from "../apart/jobTypes";
import { writerLimits } from "../writer/writeRecipe";
import { importRead } from "./importRead";
import { olderSheet } from "./olderSheet";
import { doubtQuestion, supplierQuestion, vatQuestionStep } from "./pathQuestions";
import type { PathRun, ShownStep } from "./pathTypes";
import { uncheckedStep } from "./uncheckedSteps";
import { readSheet, type SheetRead } from "./readSheet";

const failed = (why: string, advice: string): ShownStep => ({ kind: "failed", why, advice });

const notUnderstood = failed(
  "Hay demasiadas cosas de esta planilla que no entendemos.",
  "No se cambió ningún precio. Pedile al proveedor la lista en otro formato, o avisale a quien mantiene Ferrebress.",
);
const hidden = failed(
  "La planilla tiene partes escondidas y no se puede mostrar para comprobarla.",
  "Abrila en la computadora, guardala de nuevo como Excel y volvé a subirla.",
);
const twoFormats = failed(
  "Dos proveedores tienen este mismo formato y no sabemos de cuál es.",
  "Rehacé la receta de uno de los dos desde su lista.",
);
const refused = failed(
  "Alguien dijo que no es la lista entera, o que no es la nueva.",
  "Siguen los precios de ahora. Subí la lista completa cuando la tengas.",
);

// RF-LP-02: the recipe has to be written, or written again. canUseReader: an old reader knows the format.
const toWrite = async (run: PathRun, canUseReader: boolean): Promise<ShownStep> => {
  if (run.work.calls >= writerLimits.calls) return notUnderstood;
  if (!(await writerInUse(run)))
    return { kind: "noKey", who: "Quien administra las claves de servicios", canUseReader };
  return { kind: "queued", isFirstTime: run.work.redoOf === null };
};

// What a person said against the recipe goes to whoever writes it again; the rest stays.
const writeAgain = (run: PathRun, { facts, formatId, supplier }: ReadSheet): Promise<ShownStep> => {
  const { work } = run;
  // The one of a known format, which is still used meanwhile.
  if (!work.draft && work.redoOf === null) Object.assign(work, { redoOf: formatId, supplier });
  const at = run.clock().toISOString();
  const against = work.rulings.filter(({ choice }) => choice.kind === "redo" || choice.kind === "per");
  work.told.push(
    ...facts.map((answered) => ({ asked: "Lo que decide el precio", answered, userId: run.userId, at })),
    ...against.map(({ asked, answered, userId, at: when }) => ({ asked, answered, userId, at: when })),
  );
  work.rulings = facts.length ? [] : work.rulings.filter((ruling) => !against.includes(ruling));
  work.draft = null;
  return toWrite(run, false);
};

const askedStep = ({ work }: PathRun, { asked, causeKinds }: ReadSheet): ShownStep => {
  const [done, left] = [work.rulings.length, causeKinds.length];
  const turn = done + left > 1 ? { at: done + 1, of: done + left } : null;
  return { kind: "question", by: "cause", asked: asked as NonNullable<ReadSheet["asked"]>, turn };
};

const question = (by: "doubt" | "supplier" | "cause", asked: NonNullable<ReadSheet["asked"]>): ShownStep => ({
  ...{ kind: "question", by, asked, turn: null },
});

const states: {
  [State in ReadSheet["state"]]: (run: PathRun, sheet: ReadSheet) => ShownStep | Promise<ShownStep>;
} = {
  redo: writeAgain,
  refused: () => refused,
  notUnderstood: () => notUnderstood,
  asks: askedStep,
  sure: async (run, sheet) => {
    const shown = await importRead(run, sheet);
    // Another list of its supplier came in while this one was being read: it is read again, against that one.
    if (shown === "moved") return nextStep(run);
    return shown ?? question("cause", vatQuestionStep());
  },
};

const settled = async (run: PathRun, sheet: ReadSheet, read: SheetRead): Promise<ShownStep> => {
  run.work.readAs = sheet.supplier;
  const unchecked = uncheckedStep(sheet.readers);
  if (unchecked) return unchecked;
  const inForce = read.inForce[sheet.supplier];
  const isSure = inForce !== undefined && run.work.olderSureOf === inForce.importId;
  const older = isSure ? null : await olderSheet(run.db, run.sheet, { inForce, supplier: sheet.supplier });
  if (older) return { kind: "older", older };
  return states[sheet.state](run, sheet);
};

const answers: {
  [Kind in SheetJobAnswer["kind"]]: (
    run: PathRun,
    answer: Extract<SheetJobAnswer, { kind: Kind }>,
    read: SheetRead,
  ) => ShownStep | Promise<ShownStep>;
} = {
  none: (run, { reader, fault }) => {
    if (run.work.draft) Object.assign(run.work, { draft: null, fault });
    return toWrite(run, reader !== null);
  },
  two: ({ work }, { formatIds }) => {
    work.twoFormats = formatIds;
    return twoFormats;
  },
  hidden: () => hidden,
  read: (run, { sheet }, read) => settled(run, sheet, read),
};

const beforeReading = async (run: PathRun): Promise<ShownStep | null> => {
  const { work, db, sheet } = run;
  const [doubt] = work.doubts;
  if (doubt) return question("doubt", doubtQuestion(doubt, work.told.length));
  // «Rehacer la receta»: the one it has is not tried.
  if (!work.draft) return work.redoOf ? toWrite(run, false) : null;
  return work.supplier === null ? question("supplier", await supplierQuestion(db, sheet)) : null;
};

export async function nextStep(run: PathRun): Promise<ShownStep> {
  const before = await beforeReading(run);
  if (before) return before;
  const { work } = run;
  const read = await readSheet(run);
  const { answer } = read;
  // Before anything is asked to anybody: whatever it says, it could not be imported.
  const unchecked = read.unopened && uncheckedStep(read.unopened);
  Object.assign(work, { sizes: answer.sizes, twoFormats: [], isUnopened: unchecked !== null });
  return unchecked ?? answers[answer.kind](run, answer as never, read);
}
