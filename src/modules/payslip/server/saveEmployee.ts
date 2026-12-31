// RF-RS-09 RF-RS-11: writes an employee: a new one (seen: null), or their data over the version someone saw. The day they left
// is one more datum. Where their receipts go is guarded: loading a mail, or giving somebody with one another CUIL, asks the host first
// (RF-RS-45). With another CUIL it may be another person: the links sent and their phones go (RF-RS-69). Another mail for somebody already loaded has its own operation (changeEmail.ts). Its answer is the new version.
import type { Month } from "../shared/monthTypes";
import { type EmployeeData, employeeSchema } from "../shared/peopleSchemas";
import { checked } from "./checked";
import { endLinks } from "./endLinks";
import { monthBefore } from "./openMonths";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import type { OpenMonths } from "./requireOpen";
import { requireVersion } from "./requireVersion";
import type { Saving } from "./saveBusiness";
import type { PayslipTables } from "./tables";

type Stay = Pick<EmployeeData, "startedOn" | "leftOn">;

// Whoever left and is hired again is loaded again, with their own receipts and seniority: the same CUIL twice in a business, never in
// the same month.
const areApart = (one: Stay, other: Stay): boolean => {
  const [first, second] = one.startedOn <= other.startedOn ? [one, other] : [other, one];
  return first.leftOn !== null && first.leftOn.slice(0, 7) < second.startedOn.slice(0, 7);
};

// Their business is there, and nobody else who works in it at the same time has their CUIL.
const requireRoom = async ({ db }: PayslipWrite, id: string, data: EmployeeData): Promise<void> => {
  const { businessId, taxId } = data;
  const business = db.selectFrom("payslip_business").select("id").where("id", "=", businessId);
  if (!(await business.executeTakeFirst())) throw payslipRefusals.notFound();
  const others = db.selectFrom("payslip_employee").select(["started_on", "left_on"]).where("id", "!=", id);
  const same = await others.where("business_id", "=", businessId).where("tax_id", "=", taxId).execute();
  if (!same.every((stay) => areApart({ startedOn: stay.started_on, leftOn: stay.left_on }, data)))
    throw payslipRefusals.taxIdTaken();
};

// The day before a month starts: whoever leaves then worked all the months issued.
const dayBefore = (month: Month): string =>
  new Date(Date.parse(`${month}-01T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

type Kept = Pick<
  PayslipTables["payslip_employee"],
  "business_id" | "started_on" | "left_on" | "tax_id" | "email"
>;

// With receipts issued, neither the first day nor the business change, nor a leaving day inside the months issued: neither to one
// nor from one.
const isAllowed = (stored: Kept, data: EmployeeData, openFrom: Month): boolean => {
  const { businessId, startedOn, leftOn } = data;
  const isSame = stored.business_id === businessId && stored.started_on === startedOn;
  const isOpen = (day: string | null): boolean => day === null || day >= dayBefore(openFrom);
  return isSame && (leftOn === stored.left_on || [leftOn, stored.left_on].every(isOpen));
};

export interface EmployeeRules extends OpenMonths {
  // Throws when whoever writes may not say where receipts go.
  requireMail: () => void;
}

const requireSameMail = (stored: Kept, { email, taxId }: EmployeeData, requireMail: () => void): void => {
  if (email !== stored.email) throw payslipRefusals.emailApart();
  if (email !== null && taxId !== stored.tax_id) requireMail();
};

const requireChange = (stored: Kept, data: EmployeeData, { openFrom, requireMail }: EmployeeRules): void => {
  if (openFrom !== null && !isAllowed(stored, data, openFrom))
    throw payslipRefusals.monthIssued(monthBefore(openFrom));
  requireSameMail(stored, data, requireMail);
};

const rowOf = ({ businessId, file, name, taxId, startedOn, leftOn }: EmployeeData) => ({
  ...{ business_id: businessId, file, name, tax_id: taxId },
  ...{ started_on: startedOn, left_on: leftOn },
});

const add = async ({ db, now, userId }: PayslipWrite, id: string, data: EmployeeData): Promise<number> => {
  const written = { version: 1, updated_at: now, updated_by: userId };
  await db
    .insertInto("payslip_employee")
    .values({ ...rowOf(data), id, email: data.email, ...written })
    .execute();
  return 1;
};

const forgetPhones = async (write: PayslipWrite, id: string): Promise<void> => {
  await endLinks(write, id);
  await write.db.deleteFrom("payslip_phone").where("employee_id", "=", id).execute();
};

const change = async (
  write: PayslipWrite,
  { id, seen, data }: { id: string; seen: number; data: EmployeeData },
  rules: EmployeeRules,
): Promise<number> => {
  const { db, now, userId } = write;
  const query = db
    .selectFrom("payslip_employee")
    .select(["business_id", "started_on", "left_on", "tax_id", "email"]);
  const stored = await query.where("id", "=", id).executeTakeFirst();
  if (!stored) throw payslipRefusals.notFound();
  requireChange(stored, data, rules);
  const row = { ...rowOf(data), version: seen + 1, updated_at: now, updated_by: userId };
  const updating = db.updateTable("payslip_employee").set(row).where("id", "=", id);
  const result = await updating.where("version", "=", seen).executeTakeFirstOrThrow();
  await requireVersion(write, "payslip_employee", { id, result });
  if (stored.tax_id !== data.taxId) await forgetPhones(write, id);
  return row.version;
};

export const saveEmployee = async (
  write: PayslipWrite,
  { id, seen, data: given }: Saving,
  rules: EmployeeRules,
): Promise<number> => {
  const data = checked(employeeSchema, given);
  await requireRoom(write, id, data);
  if (seen !== null) return change(write, { id, seen, data }, rules);
  if (data.email !== null) rules.requireMail();
  return add(write, id, data);
};
