// RF-RS-69 ADR-0063: the last link made of a receipt, the only one that may open it.
import type { Kysely } from "kysely";
import type { PayslipTables } from "./tables";

export const lastLink = async (db: Kysely<PayslipTables>, receiptId: string): Promise<string | undefined> => {
  const links = db.selectFrom("payslip_link").select("id").where("receipt_id", "=", receiptId);
  return (await links.orderBy("made_at", "desc").orderBy("id", "desc").executeTakeFirst())?.id;
};
