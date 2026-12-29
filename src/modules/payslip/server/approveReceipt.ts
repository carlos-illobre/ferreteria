// RF-RS-25 RF-RS-62: «Aprobar»: what was seen, with nothing pending. Its answer is the new version.
import { type AskedReceipt, openReceipt } from "./openReceipt";
import type { PayslipWrite } from "./payslipWrite";
import { requireSame } from "./requireSame";
import { writeReceipt } from "./writeReceipt";

export const approveReceipt = async (write: PayslipWrite, asked: AskedReceipt): Promise<number> => {
  const opened = await openReceipt(write, asked, "approve");
  await requireSame(write, opened.receipt);
  return writeReceipt(write, opened, { approved_at: write.now, approved_by: write.userId });
};
