// RF-RS-68 RF-RS-69 ADR-0063: a new link to open an issued receipt. Being the last one made of it, the ones before open nothing any more; if its mail did not go
// out, dropLink takes it away and the one before is good again. The token never gets here: only its hash.
import type { PayslipWrite } from "./payslipWrite";
import type { PayslipTables } from "./tables";

export type NewLink = Pick<PayslipTables["payslip_link"], "id" | "receipt_id" | "token_hash" | "expires_at">;

export const makeLink = async ({ db, now }: PayslipWrite, link: NewLink): Promise<void> => {
  const unused = { mail_id: null, opened_at: null, ended_at: null };
  await db
    .insertInto("payslip_link")
    .values({ ...link, ...unused, made_at: now })
    .execute();
};
