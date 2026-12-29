// RF-RS-07: writes a business: a new one (seen: null), or its data over the version someone saw. Its answer is the new version.
import { businessSchema } from "../shared/peopleSchemas";
import { checked } from "./checked";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import { requireVersion } from "./requireVersion";

export interface Saving {
  id: string;
  // The version on the screen; null for a new one.
  seen: number | null;
  data: unknown;
}

export const saveBusiness = async (write: PayslipWrite, { id, seen, data }: Saving): Promise<number> => {
  const { db, userId, now } = write;
  const { legalName, tradeName, taxId, address } = checked(businessSchema, data);
  const taken = db.selectFrom("payslip_business").select("id").where("tax_id", "=", taxId);
  if (await taken.where("id", "!=", id).executeTakeFirst()) throw payslipRefusals.taxIdTaken();
  const row = {
    ...{ legal_name: legalName, trade_name: tradeName, tax_id: taxId, address },
    ...{ version: (seen ?? 0) + 1, updated_at: now, updated_by: userId },
  };
  if (seen === null) {
    await db
      .insertInto("payslip_business")
      .values({ ...row, id, logo: null })
      .execute();
    return row.version;
  }
  const updating = db.updateTable("payslip_business").set(row).where("id", "=", id);
  await requireVersion(write, "payslip_business", {
    ...{ id, result: await updating.where("version", "=", seen).executeTakeFirstOrThrow() },
  });
  return row.version;
};
