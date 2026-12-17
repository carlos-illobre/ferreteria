// RF-LP-06: the answer to «¿Incluye IVA?» is kept for the parser's format, to mark it the next time; a different
// answer from the previous one opens an anomaly.
import type { Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import { openAnomaly } from "@backend/app/openAnomaly";

export interface VatAnswer {
  parserId: string;
  // The supplier its format declares.
  supplier: string;
  isWithVat: boolean;
  userId: string | null;
  now: Date;
}

const said = (isWithVat: boolean): string => (isWithVat ? "con IVA" : "sin IVA");

export const saveVatAnswer = async (trx: Transaction<Database>, answer: VatAnswer): Promise<void> => {
  const previous = await trx
    .selectFrom("parser_vat")
    .select("is_with_vat")
    .where("parser_id", "=", answer.parserId)
    .executeTakeFirst();
  const value = {
    is_with_vat: answer.isWithVat ? (1 as const) : (0 as const),
    answered_at: answer.now.toISOString(),
  };
  await trx
    .insertInto("parser_vat")
    .values({ parser_id: answer.parserId, ...value })
    .onConflict((conflict) => conflict.column("parser_id").doUpdateSet(value))
    .execute();
  if (!previous || previous.is_with_vat === value.is_with_vat) return;
  await openAnomaly(trx, {
    type: "vatAnswerChanged",
    key: `${answer.parserId}:${value.answered_at}`,
    subject: answer.supplier,
    data: { parserId: answer.parserId, before: said(!answer.isWithVat), now: said(answer.isWithVat) },
    originId: null,
    userId: answer.userId,
    now: answer.now,
  });
};
