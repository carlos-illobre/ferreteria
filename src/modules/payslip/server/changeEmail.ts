// RF-RS-45: changes only an employee's mail, where their receipts go. It is apart from their other data because it asks for another
// permission. The links sent to the address before end (RF-RS-69).
import { emailSchema } from "../shared/peopleSchemas";
import { checked } from "./checked";
import { endLinks } from "./endLinks";
import type { PayslipWrite } from "./payslipWrite";
import { requireVersion } from "./requireVersion";

export const changeEmail = async (
  write: PayslipWrite,
  { id, seen, email }: { id: string; seen: number; email: unknown },
): Promise<number> => {
  const result = await write.db
    .updateTable("payslip_employee")
    .set({
      ...{ email: checked(emailSchema, email), version: seen + 1 },
      ...{ updated_at: write.now, updated_by: write.userId },
    })
    .where("id", "=", id)
    .where("version", "=", seen)
    .executeTakeFirstOrThrow();
  await requireVersion(write, "payslip_employee", { id, result });
  await endLinks(write, id);
  return seen + 1;
};
