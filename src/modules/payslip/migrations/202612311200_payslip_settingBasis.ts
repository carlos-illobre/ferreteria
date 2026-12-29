// ADR-0061 §3 RF-RS-57 RF-RS-60: what each datum was confirmed for, so it is asked again when that changes. Null in the ones from before.
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("payslip_setting").addColumn("basis", "text").execute();
};
