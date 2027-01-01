// RF-VE-17: the product a person picked last time for each text, by the text as it was read. The rules of the application go before
// what is remembered: one linked to another is that other (RF-CO-08), and one that is not for sale is none (RF-VE-06).
// One that says something else than the text is not chosen either, only shown.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { contradicts } from "@shared/likeness/contradicts";
import { likenessKey } from "@shared/likeness/likenessKey";
import { readProduct } from "@shared/likeness/readProduct";

export interface Remembered {
  id: string;
  // Its supplier discontinued it, or it contradicts the text.
  isOnlyShown: boolean;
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
    .select(["product.name", "product.brand", "product.presentation"])
    .where("paper_text.text", "in", ["", ...new Set(keys.values())])
    .where("product.status", "!=", "notForSale")
    .execute();
  const byKey = new Map(
    rows.map(({ text, status, ...row }) => [
      text,
      readProduct({ ...row, isDiscontinued: status === "discontinued" }),
    ]),
  );
  return new Map(
    [...keys].flatMap(([text, key]) => {
      const found = byKey.get(key);
      if (!found) return [];
      const { id, isDiscontinued } = found.product;
      return [[text, { id, isOnlyShown: isDiscontinued || contradicts(text, found) }] as const];
    }),
  );
};
