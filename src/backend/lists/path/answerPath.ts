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
const invalid = (): ApiError => new ApiError(400, "invalid_body", "That is no answer to this question.");

// «Ninguno de estos» of a product leaves it with its price of before; of the whole sheet, its recipe is written again with it.
const ofProducts = new Set<CauseKind>([
  "fault",
  "repeated",
  "odd",
  "unseen",
  "difference",
  "slide",
  "jump",
  "mark",
  "renamed",
]);

const isItsRow = ({ place }: AskedVariant, { tab, row }: { tab: string; row: number }): boolean =>
  place?.tab === tab && place.row === row;

const titleOr = (title: string): string | null => (title === "" ? null : title);

const cellChoice = (variant: AskedVariant, cell: Extract<Answer, { kind: "cell" }>): Choice => {
  const { piece } = variant.question;
  const column = piece?.pointable.map((place) => piece.columns[place]).find((one) => one?.at === cell.column);
  if (!column || !isItsRow(variant, cell)) throw invalid();
  return { kind: "cell", title: titleOr(column.title), column: cell.column };
};

const optionText = ({ question }: AskedVariant, id: string): string => {
  const option = question.options.find((one) => one.id === id);
  if (!option) throw invalid();
  return option.note ? `${option.text} (${option.note})` : option.text;
};

const texts: {
  [Kind in Answer["kind"]]: (variant: AskedVariant, answer: Extract<Answer, { kind: Kind }>) => string;
} = {
  option: (variant, { id }) => optionText(variant, id),
  cell: (_, { column, row }) => `La celda de la columna ${column + 1}, fila ${row}`,
  other: ({ question }, { text }) => {
    if (!question.other) throw invalid();
    return text;
  },
  unknown: () => "No sé",
};

const textOf = (variant: AskedVariant, answer: Answer): string =>
  texts[answer.kind](variant, answer as never);

const choiceOf = ({ asked }: Question, variant: AskedVariant, answer: Answer): Choice => {
  if (answer.kind === "cell") return cellChoice(variant, answer);
  if (answer.kind === "option") {
    // textOf found it among its options already.
    return variant.choices[answer.id] as Choice;
  }
  return { kind: ofProducts.has(asked.kind) ? "leave" : "redo" };
};

interface Said {
  variant: AskedVariant;
  answer: Answer;
  answered: string;
}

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

const keepers: {
  [By in Question["by"]]: (run: PathRun, shown: Question, said: Said) => Promise<void> | void;
} = {
  supplier: (run, _, { variant, answer, answered }) => {
    const option = variant.question.options.find(({ id }) => answer.kind === "option" && id === answer.id);
    return keepSupplier(run, option?.text ?? answered);
  },
  doubt: (run, _, { variant, answered }) => keepTelling(run, { asked: variant.question.ask, answered }),
  cause: (run, shown, { variant, answer }) => keepRuling(run, shown, [variant, answer]),
};

const askedIn = (path: StoredPath, questionId: string): Question => {
  const { shown } = path;
  if (shown.kind !== "question" || questionId !== questionIdOf(path)) throw movedOn();
  return shown;
};

// Keeps it in the work; the caller moves the path on.
export const keepAnswer = async (
  run: PathRun,
  path: StoredPath,
  { questionId, product, answer }: AnswerSheet,
): Promise<Answered> => {
  const shown = askedIn(path, questionId);
  const variant = variantOf(shown, product ?? 0);
  const asked = variant.question.ask;
  run.work.unknownBy = answer.kind === "unknown" ? run.userId : null;
  const answered = textOf(variant, answer);
  if (answer.kind === "unknown") return { asked, answered };
  await keepers[shown.by](run, shown, { variant, answer, answered });
  return { asked, answered };
};
