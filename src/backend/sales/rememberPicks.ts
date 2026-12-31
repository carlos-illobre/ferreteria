// RF-VE-17: when the paper sales are saved, what a person picked for each text (picksOf) is remembered, in place of what was; one
// already remembered that was used again is not forgotten.
import type { Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import type { Picks } from "./picksOf";

type Pick = Picks["picked"][number];

const keep = async (trx: Transaction<Database>, { key, productId }: Pick, day: string): Promise<void> => {
  const last = await trx
    .selectFrom("paper_text")
    .select(["product_id", "times"])
    .where("text", "=", key)
    .executeTakeFirst();
  const times = last?.product_id === productId ? last.times + 1 : 1;
  const picked = { product_id: productId, times, last_day: day };
  await trx
    .insertInto("paper_text")
    .values({ text: key, ...picked })
    .onConflict((conflict) => conflict.column("text").doUpdateSet(picked))
    .execute();
};

export const rememberPicks = async (
  trx: Transaction<Database>,
  { picked, used }: Picks,
  today: string,
): Promise<void> => {
  await trx
    .updateTable("paper_text")
    .set({ last_day: today })
    .where("text", "in", ["", ...used])
    .execute();
  for (const pick of picked) await keep(trx, pick, today);
};
