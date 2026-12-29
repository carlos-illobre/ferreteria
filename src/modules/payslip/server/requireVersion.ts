// After writing over the version someone saw: if nothing was written, it is gone (404) or someone got there first (409).
import type { UpdateResult } from "kysely";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";

export const requireVersion = async (
  { db }: PayslipWrite,
  table: "payslip_business" | "payslip_employee",
  { id, result }: { id: string; result: UpdateResult },
): Promise<void> => {
  if (result.numUpdatedRows > 0n) return;
  const stored = await db.selectFrom(table).select("id").where("id", "=", id).executeTakeFirst();
  throw stored ? payslipRefusals.changed() : payslipRefusals.notFound();
};
