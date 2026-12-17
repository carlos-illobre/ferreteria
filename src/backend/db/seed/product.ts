// The invented data of a product's own screen (CU-08, RF-IN-06, RF-IN-07) for `pnpm dev:full` and the end-to-end
// tests: the wrench has its place in the shop and a minimum above its stock, so it is suggested in the next order.
import type { Kysely } from "kysely";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

export const seed = async (db: Kysely<Database>): Promise<void> => {
  await db
    .updateTable("product")
    .set({ location: "Pasillo 2 · Estante C", min_stock_milli: 4000 })
    .where("id", "=", commonIds.products.wrench)
    .execute();
};
