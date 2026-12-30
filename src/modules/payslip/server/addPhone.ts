// RF-RS-67 ADR-0063: the phone an employee linked in person: its public key. An employee has as many as the host lets; a key is of one employee.
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import type { PayslipTables } from "./tables";

export type PhoneKey = Pick<PayslipTables["payslip_phone"], "id" | "public_key" | "counter" | "transports">;

export const addPhone = async (
  { db, now, userId }: PayslipWrite,
  employeeId: string,
  { key, most }: { key: PhoneKey; most: number },
): Promise<void> => {
  const employee = db.selectFrom("payslip_employee").select("id").where("id", "=", employeeId);
  if (!(await employee.executeTakeFirst())) throw payslipRefusals.notFound();
  const known = db.selectFrom("payslip_phone").select("id").where("id", "=", key.id);
  if (await known.executeTakeFirst()) throw payslipRefusals.changed();
  const own = db.selectFrom("payslip_phone").select("id").where("employee_id", "=", employeeId);
  if ((await own.execute()).length >= most) throw payslipRefusals.tooManyPhones();
  const phone = { ...key, employee_id: employeeId, linked_at: now, linked_by: userId };
  await db.insertInto("payslip_phone").values(phone).execute();
};
