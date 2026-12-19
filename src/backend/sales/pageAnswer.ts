// RF-GE-10, ADR-0034 §1: a notebook page typed by hand from its photo, as the reading of that photo should have said
// it: its day and each line with the product's name, how many, the price noted, how it was paid and, on account, the
// customer's name. What was written is not known by hand: the line says the product's name.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { ExampleAnswer } from "@backend/reading/keepExample";
import type { PaperSales } from "@shared/sales/types";

const namesOf = async (db: Kysely<Database>, table: "product" | "customer", ids: string[]) =>
  new Map(
    (
      await db
        .selectFrom(table)
        .select(["id", "name"])
        .where("id", "in", ["", ...ids])
        .execute()
    ).map(({ id, name }) => [id, name]),
  );

export const pageAnswer = async (db: Kysely<Database>, paper: PaperSales): Promise<ExampleAnswer> => {
  const products = await namesOf(
    db,
    "product",
    paper.sales.flatMap(({ lines }) => lines.map(({ productId }) => productId)),
  );
  const customers = await namesOf(
    db,
    "customer",
    paper.sales.flatMap(({ customerId }) => (customerId ? [customerId] : [])),
  );
  const lines = paper.sales.flatMap((sale) =>
    sale.lines.map((line) => {
      // paperFacts already checked that every product and customer exists.
      const product = products.get(line.productId) as string;
      return {
        ...{ written: product, product, quantity: line.quantity, price: line.price },
        ...{
          paymentMethod: sale.paymentMethod,
          customer: sale.customerId ? (customers.get(sale.customerId) as string) : null,
        },
      };
    }),
  );
  return { kind: "notebook", answer: { day: paper.day, lines } };
};
