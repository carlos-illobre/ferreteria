// CU-04 RF-LP-21 ADR-0067 §7: the path of a sheet as its screen gets it: of a question, over the product asked for, with who said «No sé».
import type { Kysely } from "kysely";
import { personName } from "@backend/app/personName";
import type { Database } from "@backend/db/schema";
import type { SheetPath, SheetQuestion, SheetStep } from "@shared/lists/sheetPathTypes";
import type { AskedVariant } from "../question/askedCause";
import type { StoredPath } from "./pathStore";
import type { ShownStep } from "./pathTypes";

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

export const supplierOf = async (
  db: Kysely<Database>,
  { work, sheet }: StoredPath,
): Promise<string | null> => {
  if (work.supplier !== null) return work.supplier;
  const format = await db
    .selectFrom("supplier")
    .select("name")
    .where("id", "=", sheet.supplier_id)
    .executeTakeFirst();
  return format?.name ?? null;
};

export const shownPath = async (db: Kysely<Database>, path: StoredPath, product = 0): Promise<SheetPath> => {
  const { shown, sheet } = path;
  const step: SheetStep =
    shown.kind === "question"
      ? { kind: "question", question: await questionOf(db, path, [shown, product]) }
      : shown;
  return { sheetId: sheet.id, file: sheet.file_name, supplier: await supplierOf(db, path), step };
};
