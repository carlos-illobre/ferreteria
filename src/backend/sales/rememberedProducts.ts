// RF-VE-17: the product a person picked last time for each text, by the text as it was read. The rules of the application go before
// what is remembered: one linked to another is that other (RF-CO-08), and one that is not for sale is none (RF-VE-06).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { likenessKey } from "@shared/likeness/likenessKey";

export interface Remembered {
  id: string;
  isDiscontinued: boolean;
}

export const rememberedProducts = async (
  db: Kysely<Database>,
  texts: readonly string[],
): Promise<Map<string, Remembered>> => {
  const keys = new Map(texts.map((text) => [text, likenessKey(text)]));
  const rows = await db
    .selectFrom("paper_text")
    .innerJoin("product as picked", "picked.id", "paper_text.product_id")
    .innerJoin("product", (join) =>
      join.on((eb) => eb("product.id", "=", eb.fn.coalesce("picked.linked_product_id", "picked.id"))),
    )
    .select(["paper_text.text", "product.id", "product.status"])
    .where("paper_text.text", "in", ["", ...new Set(keys.values())])
    .where("product.status", "!=", "notForSale")
    .execute();
  const byKey = new Map(
    rows.map(({ text, id, status }) => [text, { id, isDiscontinued: status === "discontinued" }]),
  );
  return new Map(
    [...keys].flatMap(([text, key]) => {
      const found = byKey.get(key);
      return found ? [[text, found] as const] : [];
    }),
  );
};
