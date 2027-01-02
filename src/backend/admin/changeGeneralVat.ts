// RF-PR-16, ADR-0065, ADR-0029 §2: the parameter «IVA» changed: every product whose list does not say its rate takes the new one,
// and the devices download them again. The rate there was is kept, for the cost of what was sold before and is written
// later (app/vatRateAt); what was already sold, received or ordered keeps its own. Returns the new catalog version.
import type { Transaction } from "kysely";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import type { Database } from "@backend/db/schema";

export const changeGeneralVat = async (
  trx: Transaction<Database>,
  { beforeE2, nowE2, changedAt }: { beforeE2: number; nowE2: number; changedAt: string },
): Promise<number> => {
  await trx
    .insertInto("general_vat_change")
    .values({ changed_at: changedAt, before_e2: beforeE2 })
    // Twice in the same instant: the first one says what there was.
    .onConflict((conflict) => conflict.doNothing())
    .execute();
  await trx.updateTable("product").set({ vat_rate_e2: nowE2 }).where("is_vat_general", "=", 1).execute();
  const repriced = trx.selectFrom("product").select("id").where("is_vat_general", "=", 1);
  return bumpCatalogVersion(trx, repriced);
};
