// RF-AN-02, RF-IN-05, RF-IN-13: «Volver a contar»: the product goes first among Inventario's suggestions until it is
// counted again (count/countScreen).
import type { Transaction } from "kysely";
import type { Database } from "@backend/db/schema";

export const askRecount = async (trx: Transaction<Database>, productId: string, now: Date): Promise<void> => {
  const asked_at = now.toISOString();
  await trx
    .insertInto("recount")
    .values({ product_id: productId, asked_at })
    .onConflict((conflict) => conflict.column("product_id").doUpdateSet({ asked_at }))
    .execute();
};
