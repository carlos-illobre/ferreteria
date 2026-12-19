// RF-GE-10, ADR-0034 §1: a delivery note typed by hand from its photo, as the reading of that photo should have said
// it: its supplier, number and day, and each line with the supplier's code of its product and the name it was
// received by (a provisional one, by the name given), how many and at what price; and the invoice that came with it.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { ExampleAnswer } from "@backend/reading/keepExample";
import type { SaveReceiving } from "@shared/receive/types";

export const noteAnswer = async (db: Kysely<Database>, receiving: SaveReceiving): Promise<ExampleAnswer> => {
  const ids = receiving.lines.flatMap(({ productId }) => (productId ? [productId] : []));
  const products = new Map(
    // "" keeps the list from being empty when every line is a new provisional product.
    (await db.selectFrom("product").select(["id", "code", "name"]).where("id", "in", ["", ...ids]).execute()).map(
      (product) => [product.id, product],
    ),
  );
  const lines = receiving.lines.map((line) => {
    const product = line.productId ? products.get(line.productId) : undefined;
    const text = line.provisionalName ?? (line.readText || product?.name) ?? "";
    return { code: product?.code ?? null, text, quantity: line.quantity, price: line.price };
  });
  const { supplier, number, date, invoice } = receiving;
  return { kind: "deliveryNote", answer: { supplier, number: number || null, date, lines, invoice } };
};
