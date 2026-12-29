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

// With receipts issued, the month they start from is what they say (RF-RS-30).
const requireSameStart = async ({ db }: PayslipWrite, id: string, firstMonth: string): Promise<void> => {
  const receipts = db.selectFrom("payslip_receipt").select("id").where("business_id", "=", id);
  if (!(await receipts.where("number", "is not", null).executeTakeFirst())) return;
  const stored = db.selectFrom("payslip_business").select("first_month").where("id", "=", id);
  const { first_month: first } = await stored.executeTakeFirstOrThrow();
  if (first !== firstMonth) throw payslipRefusals.firstMonthFixed();
};

export const saveBusiness = async (write: PayslipWrite, { id, seen, data }: Saving): Promise<number> => {
  const { db, userId, now } = write;
  const { legalName, tradeName, taxId, address, firstMonth, paymentPlace } = checked(businessSchema, data);
  const taken = db.selectFrom("payslip_business").select("id").where("tax_id", "=", taxId);
  if (await taken.where("id", "!=", id).executeTakeFirst()) throw payslipRefusals.taxIdTaken();
  if (seen !== null) await requireSameStart(write, id, firstMonth);
  const row = {
    ...{ legal_name: legalName, trade_name: tradeName, tax_id: taxId, address },
    ...{ first_month: firstMonth, payment_place: paymentPlace },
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
