// RF-CO-08, RF-AN-02: each provisional product a receiving made opens its anomaly with the listed product of the
// same supplier that looks most like it, to link it in one tap («Vincular con el sugerido»); none when no listed
// product shares a word with it.
import type { Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import { closestProduct } from "./closestProduct";
import type { EnteringLine } from "./receivedLines";
import type { Found } from "./receivingAnomalies";

const listedOf = (trx: Transaction<Database>, supplierId: string) =>
  trx
    .selectFrom("product")
    .select(["id", "search_text as searchText"])
    .where("supplier_id", "=", supplierId)
    .where("status", "!=", "provisional")
    .where("linked_product_id", "is", null)
    .orderBy("name")
    .execute();

export const provisionalAnomalies = async (
  trx: Transaction<Database>,
  { supplierId, lines }: { supplierId: string; lines: EnteringLine[] },
): Promise<Found[]> => {
  const provisional = lines.filter(({ isProvisional }) => isProvisional);
  if (!provisional.length) return [];
  const listed = await listedOf(trx, supplierId);
  return provisional.map(({ productId, name }) => {
    const closest = closestProduct(listed, name);
    const data = {
      productId,
      suggestedId: closest?.product.id ?? null,
      similarity: closest ? Math.round(closest.score * 100) : 0,
    };
    return { type: "provisionalProduct" as const, key: productId, subject: name, data };
  });
};
