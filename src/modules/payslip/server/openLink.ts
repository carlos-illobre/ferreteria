// RF-RS-68 to RF-RS-70 ADR-0063: the receipt a link opens to one of its employee's phones, already proved by the host: its PDF as it was issued. Null, always the same, if there is no
// such link, it is somebody else's, it expired or was ended, another was sent after it, or the receipt was voided. The first time is written.
import type { Kysely } from "kysely";
import { lastLink } from "./lastLink";
import type { PayslipTables } from "./tables";

export interface OpenedLink {
  pdf: Buffer;
  expiresAt: string;
}

export interface AskedLink {
  tokenHash: string;
  employeeId: string;
  now: string;
}

const find = (db: Kysely<PayslipTables>, { tokenHash, employeeId, now }: AskedLink) =>
  db
    .selectFrom("payslip_link")
    .innerJoin("payslip_receipt", "payslip_receipt.id", "payslip_link.receipt_id")
    .select(["payslip_link.id", "payslip_link.receipt_id", "payslip_link.expires_at", "payslip_receipt.pdf"])
    .where("payslip_link.token_hash", "=", tokenHash)
    .where("payslip_link.ended_at", "is", null)
    .where("payslip_link.expires_at", ">", now)
    .where("payslip_receipt.employee_id", "=", employeeId)
    .where("payslip_receipt.status", "=", "issued")
    .executeTakeFirst();

export const openLink = async (db: Kysely<PayslipTables>, asked: AskedLink): Promise<OpenedLink | null> => {
  const link = await find(db, asked);
  if (!link || (await lastLink(db, link.receipt_id)) !== link.id) return null;
  const opening = db.updateTable("payslip_link").set({ opened_at: asked.now }).where("id", "=", link.id);
  await opening.where("opened_at", "is", null).execute();
  return { pdf: Buffer.from(String(link.pdf), "base64"), expiresAt: link.expires_at };
};
