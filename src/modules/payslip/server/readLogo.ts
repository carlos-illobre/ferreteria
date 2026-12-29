// RF-RS-07: a business's logo, or null without one.
import type { Kysely } from "kysely";
import type { PayslipTables } from "./tables";

export const readLogo = async (
  db: Kysely<PayslipTables>,
  businessId: string,
): Promise<Uint8Array<ArrayBuffer> | null> => {
  const row = await db
    .selectFrom("payslip_business")
    .select("logo")
    .where("id", "=", businessId)
    .executeTakeFirst();
  return row?.logo ? new Uint8Array(Buffer.from(row.logo, "base64")) : null;
};
