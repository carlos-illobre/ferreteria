// CU-04 RF-LP-21 ADR-0067 §7: the path of a sheet as its screen gets it: of a question, over the product asked for, with who said «No sé».
import type { Kysely } from "kysely";
import { personName } from "@backend/app/personName";
import type { Database } from "@backend/db/schema";
import type { SheetPath, SheetQuestion, SheetStep } from "@shared/lists/sheetPathTypes";
import type { AskedVariant } from "../question/askedCause";
import type { StoredPath } from "./pathStore";
import { secondsLeft } from "./importWait";
import type { LastSaid, ShownStep } from "./pathTypes";

// The question of this round: an answer to another one comes late.
export const questionIdOf = ({ round }: StoredPath): string => `question-${round}`;

type Question = Extract<ShownStep, { kind: "question" }>;

// Past the last product, the first one again.
export const variantOf = ({ asked }: Question, product: number): AskedVariant =>
  asked.variants[product % asked.variants.length] as AskedVariant;

const questionOf = async (
  db: Kysely<Database>,
  path: StoredPath,
  [shown, product]: [Question, number],
): Promise<SheetQuestion> => {
  const { unknownBy } = path.work;
  return {
    ...variantOf(shown, product).question,
    ...{ id: questionIdOf(path), turn: shown.turn },
    unknownBy: unknownBy && (await personName(db, unknownBy)),
  };
};

export const supplierOf = ({ work }: StoredPath): string | null => work.supplier ?? work.readAs;

// What that person may still take back: their own last answer, until the list is imported.
export const lastOf = ({ work: { last }, shown }: StoredPath, userId: string): LastSaid | null =>
  last?.userId === userId && shown.kind !== "imported" ? last : null;

export interface Viewer {
  db: Kysely<Database>;
  now: Date;
  userId: string;
  // «Ver otro producto», from 0.
  product?: number;
}

const stepOf = async (path: StoredPath, { db, now, product = 0 }: Viewer): Promise<SheetStep> => {
  const { shown } = path;
  if (shown.kind === "question")
    return { kind: "question", question: await questionOf(db, path, [shown, product]) };
  return shown.kind === "importing" ? { kind: "importing", seconds: secondsLeft(shown, now) } : shown;
};

export const shownPath = async (path: StoredPath, viewer: Viewer): Promise<SheetPath> => {
  const { sheet } = path;
  const last = lastOf(path, viewer.userId);
  return {
    ...{ sheetId: sheet.id, file: sheet.file_name, supplier: supplierOf(path) },
    step: await stepOf(path, viewer),
    undo: last && { id: last.id, text: last.text },
  };
};
