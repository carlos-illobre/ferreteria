// ADR-0061 §3: everything the accountant wrote about some owners.
import type { Kysely } from "kysely";
import type { SettingId } from "../shared/settings";
import type { SettingRow } from "../shared/settledRows";
import type { PayslipTables } from "./tables";

export const rowsOf = async (db: Kysely<PayslipTables>, owners: readonly string[]): Promise<SettingRow[]> => {
  const rows = await db.selectFrom("payslip_setting").selectAll().where("owner_id", "in", owners).execute();
  return rows.map((row) => ({
    ...{ setting: row.setting as SettingId, version: row.version, source: row.source },
    ...{ from: row.from_month, until: row.until_month, content: JSON.parse(row.content) as unknown },
    basis: row.basis === null ? null : (JSON.parse(row.basis) as unknown),
  }));
};
