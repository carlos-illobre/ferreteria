// RF-PR-16, RF-LP-06, ADR-0065: the VAT rate a product had at an instant, in hundredths of a percent, as an expression for a query over
// `product`. It is told backwards from what changed after: the first list that changed the product's rate says what it was and
// whether it was the general one; if it was, the first change of the general rate says how much that was then.
import { expressionBuilder, type Expression, type ExpressionWrapper } from "kysely";
import type { Database } from "@backend/db/schema";

export const vatRateAt = (at: Expression<string>): ExpressionWrapper<Database, "product", number> => {
  const eb = expressionBuilder<Database, "product">();
  const nextList = eb
    .selectFrom("vat_rate_change as change")
    .innerJoin("list_import", "list_import.id", "change.import_id")
    .whereRef("change.product_id", "=", "product.id")
    .where("list_import.imported_at", ">", at)
    .orderBy("list_import.imported_at")
    .limit(1);
  const general = eb
    .selectFrom("general_vat_change")
    .select("general_vat_change.before_e2")
    .where("general_vat_change.changed_at", ">", at)
    .orderBy("general_vat_change.changed_at")
    .limit(1);
  const wasGeneral = eb.fn.coalesce(nextList.select("change.was_vat_general"), "product.is_vat_general");
  return eb.fn.coalesce(
    eb.case().when(wasGeneral, "=", 1).then(general).end(),
    nextList.select("change.before_e2"),
    "product.vat_rate_e2",
  );
};
