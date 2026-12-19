// RF-GE-10, ADR-0034 §1: a photo typed by hand while no provider is chosen, once its screen confirms it: kept with
// what was confirmed (its correct answer for the test) until its kind has its examples (6 delivery notes,
// 6 invoices, 4 notebook pages, 4 receipts); with the 20th, Anomalías asks the owner to check them. Beyond its
// kind's count, it goes as every photo. The count is read and written in one transaction (ADR-0022 §5).
import type { Kysely, Transaction } from "kysely";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { Database } from "@backend/db/schema";
import type { DocumentKind } from "@shared/reading/types";
import type { DocumentOf } from "./documentSchemas";
import { dropExample } from "./dropExample";

export const exampleCounts: Record<DocumentKind, number> = {
  deliveryNote: 6,
  invoice: 6,
  notebook: 4,
  receipt: 4,
};

const allExamples = Object.values(exampleCounts).reduce((sum, count) => sum + count, 0);

// What a screen confirmed, in the reading schema of its kind of document.
export type ExampleAnswer = { [K in DocumentKind]: { kind: K; answer: DocumentOf<K> } }[DocumentKind];

const keptCount = async (trx: Transaction<Database>, kind?: DocumentKind): Promise<number> => {
  const query = trx
    .selectFrom("ai_example")
    .select((eb) => eb.fn.countAll<number | string>().as("kept"))
    .where("answer", "is not", null);
  const { kept } = await (kind ? query.where("kind", "=", kind) : query).executeTakeFirstOrThrow();
  return Number(kept);
};

interface Kept {
  id: string;
  now: Date;
}

const keep = async (trx: Transaction<Database>, { id, now }: Kept, { kind, answer }: ExampleAnswer) => {
  if ((await keptCount(trx, kind)) >= exampleCounts[kind]) return false;
  const { numUpdatedRows } = await trx
    .updateTable("ai_example")
    .set({ answer: JSON.stringify(answer) })
    .where("id", "=", id)
    .where("kind", "=", kind)
    .where("answer", "is", null)
    .executeTakeFirstOrThrow();
  if (numUpdatedRows === 0n) return false;
  if ((await keptCount(trx)) === allExamples)
    await openAnomaly(trx, {
      ...{ type: "aiExamples", key: "aiExamples", subject: `${allExamples} fotos` },
      ...{ data: { examples: allExamples }, originId: null, userId: null, now },
    });
  return true;
};

export const keepExample = async (
  db: Kysely<Database>,
  { filesDir, id, now }: { filesDir: string; id: string; now: Date },
  answer: ExampleAnswer,
): Promise<void> => {
  const isKept = await db.transaction().execute((trx) => keep(trx, { id, now }, answer));
  if (!isKept) await dropExample(db, filesDir, id);
};
