// CU-16, RF-RE-02 «compras»: the goods received in some business days (CU-13): each delivery note line at the price
// read, which comes without VAT (RF-CO-09), plus the VAT its product had when it came in (ADR-0065), so it compares with sales and invoices.
import type { Kysely } from "kysely";
import { vatRateAt } from "@backend/app/vatRateAt";
import type { Database } from "@backend/db/schema";

export const purchasesOf = async (
  db: Kysely<Database>,
  range: { from: string; to: string },
): Promise<number> => {
  const { e4 } = await db
    .selectFrom("receiving_line as line")
    .innerJoin("receiving", "receiving.id", "line.receiving_id")
    .innerJoin("product", "product.id", "line.product_id")
    .select((eb) => {
      // Ten-thousandths of a peso per line, so a year's sum stays a safe integer.
      const net = eb.parens(
        eb.parens("line.quantity_milli", "*", eb.ref("line.unit_price_e4")),
        "/",
        eb.lit(1000),
      );
      const withVat = eb(
        eb.parens(net, "*", eb.parens(vatRateAt(eb.ref("receiving.created_at")), "+", eb.lit(10_000))),
        "/",
        eb.lit(10_000),
      );
      return eb.fn.sum<number | string | null>(withVat).as("e4");
    })
    .where("receiving.day", ">=", range.from)
    .where("receiving.day", "<=", range.to)
    .executeTakeFirstOrThrow();
  // PostgreSQL answers sums as text; null without receivings.
  return Math.round(Number(e4) / 10_000);
};
