// RF-RS-09 RF-RS-11: writes an employee: a new one (seen: null), or their data over the version someone saw. The day they left
// is one more datum. Its answer is the new version.
import { type EmployeeData, employeeSchema } from "../shared/peopleSchemas";
import { checked } from "./checked";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import { requireVersion } from "./requireVersion";
import type { Saving } from "./saveBusiness";

// Their business is there, and nobody else in it has their CUIL.
const requireRoom = async ({ db }: PayslipWrite, id: string, data: EmployeeData): Promise<void> => {
  const { businessId, taxId } = data;
  const business = db.selectFrom("payslip_business").select("id").where("id", "=", businessId);
  if (!(await business.executeTakeFirst())) throw payslipRefusals.notFound();
  const taken = db.selectFrom("payslip_employee").select("id").where("id", "!=", id);
  const same = taken.where("business_id", "=", businessId).where("tax_id", "=", taxId);
  if (await same.executeTakeFirst()) throw payslipRefusals.taxIdTaken();
};

export const saveEmployee = async (write: PayslipWrite, { id, seen, data }: Saving): Promise<number> => {
  const { db, userId, now } = write;
  const employee = checked(employeeSchema, data);
  await requireRoom(write, id, employee);
  const { businessId, file, name, taxId, startedOn, leftOn, email } = employee;
  const row = {
    ...{ business_id: businessId, file, name, tax_id: taxId, email },
    ...{ started_on: startedOn, left_on: leftOn },
    ...{ version: (seen ?? 0) + 1, updated_at: now, updated_by: userId },
  };
  if (seen === null) {
    await db
      .insertInto("payslip_employee")
      .values({ ...row, id })
      .execute();
    return row.version;
  }
  const updating = db.updateTable("payslip_employee").set(row).where("id", "=", id);
  const result = await updating.where("version", "=", seen).executeTakeFirstOrThrow();
  await requireVersion(write, "payslip_employee", { id, result });
  return row.version;
};
