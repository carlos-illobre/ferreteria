// RF-RS-09 RF-RS-11: writes an employee: a new one (seen: null), or their data over the version someone saw. The day they left
// is one more datum. Its answer is the new version.
import type { Month } from "../shared/monthTypes";
import { type EmployeeData, employeeSchema } from "../shared/peopleSchemas";
import { checked } from "./checked";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import type { OpenMonths } from "./requireOpen";
import { requireVersion } from "./requireVersion";
import type { Saving } from "./saveBusiness";
import type { PayslipTables } from "./tables";

// Their business is there, and nobody else in it has their CUIL.
const requireRoom = async ({ db }: PayslipWrite, id: string, data: EmployeeData): Promise<void> => {
  const { businessId, taxId } = data;
  const business = db.selectFrom("payslip_business").select("id").where("id", "=", businessId);
  if (!(await business.executeTakeFirst())) throw payslipRefusals.notFound();
  const taken = db.selectFrom("payslip_employee").select("id").where("id", "!=", id);
  const same = taken.where("business_id", "=", businessId).where("tax_id", "=", taxId);
  if (await same.executeTakeFirst()) throw payslipRefusals.taxIdTaken();
};

// The day before a month starts: whoever leaves then worked all the months issued.
const dayBefore = (month: Month): string =>
  new Date(Date.parse(`${month}-01T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

type Kept = Pick<PayslipTables["payslip_employee"], "business_id" | "started_on" | "left_on">;

// With receipts issued, neither the first day nor the business change, nor a leaving day inside the months issued: neither to one
// nor from one.
const isAllowed = (stored: Kept, data: EmployeeData, openFrom: Month): boolean => {
  const { businessId, startedOn, leftOn } = data;
  const isSame = stored.business_id === businessId && stored.started_on === startedOn;
  const isOpen = (day: string | null): boolean => day === null || day >= dayBefore(openFrom);
  return isSame && (leftOn === stored.left_on || [leftOn, stored.left_on].every(isOpen));
};

const requireSame = async (
  { db }: PayslipWrite,
  { id, data }: { id: string; data: EmployeeData },
  openFrom: Month,
): Promise<void> => {
  const query = db.selectFrom("payslip_employee").select(["business_id", "started_on", "left_on"]);
  const stored = await query.where("id", "=", id).executeTakeFirst();
  if (stored && !isAllowed(stored, data, openFrom)) throw payslipRefusals.monthIssued();
};

export const saveEmployee = async (
  write: PayslipWrite,
  { id, seen, data }: Saving,
  { openFrom }: OpenMonths,
): Promise<number> => {
  const { db, userId, now } = write;
  const employee = checked(employeeSchema, data);
  await requireRoom(write, id, employee);
  if (openFrom !== null) await requireSame(write, { id, data: employee }, openFrom);
  const { businessId, file, name, taxId, startedOn, leftOn, email } = employee;
  const row = {
    ...{ business_id: businessId, file, name, tax_id: taxId },
    ...{ started_on: startedOn, left_on: leftOn },
    ...{ version: (seen ?? 0) + 1, updated_at: now, updated_by: userId },
  };
  if (seen === null) {
    await db
      .insertInto("payslip_employee")
      .values({ ...row, id, email })
      .execute();
    return row.version;
  }
  // Their mail has its own operation and permission (changeEmail.ts).
  const updating = db.updateTable("payslip_employee").set(row).where("id", "=", id);
  const result = await updating.where("version", "=", seen).executeTakeFirstOrThrow();
  await requireVersion(write, "payslip_employee", { id, result });
  return row.version;
};
