// POST /api/lists/answer (CU-04 RF-LP-21, ADR-0067 §7 §8): what a person says to the question of a sheet: one of its options, the right cell of
// the product's row, something else in a few words, or «No sé», which leaves it for whoever may import lists. An answer never writes
// a value. It is kept with who, when and over which row; an answer to another question comes late (409).
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AnswerSheet } from "@shared/lists/sheetPathTypes";
import type { AskedVariant } from "../question/askedCause";
import type { CauseKind, Choice, Ruling } from "../settle/causeTypes";
import type { StoredPath } from "./pathStore";
import type { PathRun, ShownStep } from "./pathTypes";
import { questionIdOf, variantOf } from "./shownPath";

type Question = Extract<ShownStep, { kind: "question" }>;
type Answer = AnswerSheet["answer"];

// What was asked and what was said, in words: for Actividad and for whoever reads it later.
export interface Answered {
  asked: string;
  answered: string;
}

const movedOn = (): ApiError => new ApiError(409, "sheet_moved_on", "The sheet asks something else now.");
const invalid = (): ApiError => new ApiError(400, "invalid_request", "That is no answer to this question.");

// «Ninguno de estos» of a product leaves it with its price of before; of the whole sheet, its recipe is written again with it.
const ofProducts = new Set<CauseKind>(["fault", "repeated", "odd", "unseen", "difference", "slide", "jump"]);

const cellChoice = ({ place, question }: AskedVariant, cell: Extract<Answer, { kind: "cell" }>): Choice => {
  const column = question.piece?.columns.find(({ at }) => at === cell.column);
  const isItsRow = place?.tab === cell.tab && place.row === cell.row;
  if (!question.canPoint || !isItsRow || !column) throw invalid();
  return { kind: "cell", title: column.title || null, column: cell.column };
};

const textOf = ({ question }: AskedVariant, answer: Answer): string => {
  if (answer.kind === "other") return answer.text;
  if (answer.kind === "cell") return `La celda de la columna ${answer.column + 1}, fila ${answer.row}`;
  const option = question.options.find(({ id }) => answer.kind === "option" && id === answer.id);
  if (!option) throw invalid();
  return option.note ? `${option.text} (${option.note})` : option.text;
};

const choiceOf = ({ asked }: Question, variant: AskedVariant, answer: Answer): Choice => {
  if (answer.kind === "cell") return cellChoice(variant, answer);
  if (answer.kind === "option") {
    const choice = variant.choices[answer.id];
    if (!choice) throw invalid();
    return choice;
  }
  return { kind: ofProducts.has(asked.kind) ? "leave" : "redo" };
};

const keepRuling = (run: PathRun, shown: Question, [variant, answer]: [AskedVariant, Answer]): void => {
  const { key, kind, rowKeys, titles } = shown.asked;
  const ruling: Ruling = {
    ...{ key, kind, rowKeys, titles, choice: choiceOf(shown, variant, answer) },
    ...{ asked: variant.question.ask, answered: textOf(variant, answer) },
    ...{ userId: run.userId, at: run.clock().toISOString(), place: variant.place },
  };
  run.work.rulings.push(ruling);
};

const mostSupplierLetters = 100;

// The name as it is known, if it is: another capital is not another supplier.
const keepSupplier = async ({ db, work }: PathRun, said: string): Promise<void> => {
  const name = said.replace(/\s+/g, " ").trim().slice(0, mostSupplierLetters);
  const rows = await db.selectFrom("supplier").select("name").execute();
  work.supplier = rows.find((one) => one.name.toLowerCase() === name.toLowerCase())?.name ?? name;
};

const keepTelling = ({ work, userId, clock }: PathRun, { asked, answered }: Answered): void => {
  work.told.push({ asked, answered, userId, at: clock().toISOString() });
  work.doubts.shift();
  // With what it did not know, it is written again.
  if (!work.doubts.length) work.draft = null;
};

// Keeps it in the work; the caller moves the path on.
export const keepAnswer = async (
  run: PathRun,
  path: StoredPath,
  { questionId, product = 0, answer }: AnswerSheet,
): Promise<Answered> => {
  const { shown } = path;
  if (shown.kind !== "question" || questionId !== questionIdOf(path)) throw movedOn();
  const variant = variantOf(shown, product);
  const asked = variant.question.ask;
  if (answer.kind === "unknown") {
    run.work.unknownBy = run.userId;
    return { asked, answered: "No sé" };
  }
  const option = variant.question.options.find(({ id }) => answer.kind === "option" && id === answer.id);
  const answered = textOf(variant, answer);
  run.work.unknownBy = null;
  if (shown.by === "supplier") await keepSupplier(run, option?.text ?? answered);
  else if (shown.by === "doubt") keepTelling(run, { asked, answered });
  else keepRuling(run, shown, [variant, answer]);
  return { asked, answered };
};
