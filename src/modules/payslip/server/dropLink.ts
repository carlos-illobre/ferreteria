// ADR-0063: a link whose mail surely did not go out: nobody has it.
import type { PayslipWrite } from "./payslipWrite";

export const dropLink = async ({ db }: PayslipWrite, id: string): Promise<void> => {
  await db.deleteFrom("payslip_link").where("id", "=", id).execute();
};
