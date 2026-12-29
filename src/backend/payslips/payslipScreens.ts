// What the data screens of Recibos de sueldo show (CU-26, RF-RS-07, RF-RS-09, RF-RS-59 to RF-RS-61, RF-RS-63).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { listPending } from "@modules/payslip/server/listPending";
import { firstOpenOf, nextToMake } from "@modules/payslip/server/openMonths";
import { ordinaryMonth } from "@modules/payslip/server/ordinaryMonth";
import { payslipRefusals } from "@modules/payslip/server/payslipRefusals";
import { readBusinesses, readEmployees } from "@modules/payslip/server/readPeople";
import { readRecord } from "@modules/payslip/server/readRecord";
import { readScale } from "@modules/payslip/server/readScale";
import { readSettings } from "@modules/payslip/server/readSettings";
import { agreementId } from "@modules/payslip/shared/agreementId";
import type { StoredBusiness, StoredEmployee } from "@modules/payslip/shared/payrollViews";
import { readerFor } from "@modules/payslip/shared/settingReader";
import type { Contents } from "@modules/payslip/shared/settings";
import type {
  BusinessDetail,
  EmployeeData,
  EmployeeRow,
  PendingData,
  PeopleData,
  ScaleData,
} from "@shared/payslips/types";
import { payslipDb } from "./payslipWrite";

// While nobody says a business's first month, the one it is.
const orThis = (c: Context<AppEnv>, month: string | null): string =>
  month ?? businessDay(c.var.clock()).slice(0, 7);
// RF-RS-63: what is filled in of somebody, or of a business, is read and written from their first month without a receipt.
const monthOf = async (c: Context<AppEnv>, ownerId: string): Promise<string> =>
  orThis(c, await firstOpenOf(payslipDb(c), ownerId));
const nextMonth = async (c: Context<AppEnv>): Promise<string> => orThis(c, await nextToMake(payslipDb(c)));

const byId = <T extends { id: string }>(rows: readonly T[], id: string): T => {
  const row = rows.find((one) => one.id === id);
  if (!row) throw payslipRefusals.notFound();
  return row;
};

const storedPeople = async (
  c: Context<AppEnv>,
): Promise<{ businesses: StoredBusiness[]; employees: StoredEmployee[] }> => ({
  businesses: await readBusinesses(payslipDb(c)),
  employees: await readEmployees(payslipDb(c)),
});

const rowOf = async (c: Context<AppEnv>, employee: StoredEmployee, month: string): Promise<EmployeeRow> => {
  const db = payslipDb(c);
  const read = readerFor(await readRecord(db, employee.id), month);
  const week = read("hours").content as Contents["hours"];
  return {
    ...{ ...employee, category: String(read("category").content), hours: week.hours },
    ordinary: await ordinaryMonth(db, employee.id, month),
  };
};

export const peopleData = async (c: Context<AppEnv>): Promise<PeopleData> => {
  const { employees, businesses } = await storedPeople(c);
  const month = await nextMonth(c);
  const rows = await Promise.all(employees.map((employee) => rowOf(c, employee, month)));
  return { month, businesses, employees: rows };
};

export const scaleData = async (c: Context<AppEnv>): Promise<ScaleData> => {
  const [db, month] = [payslipDb(c), await monthOf(c, agreementId)];
  return { month, ...(await readScale(db, month)), settings: await readSettings(db, agreementId, month) };
};

export const employeeData = async (c: Context<AppEnv>, id: string): Promise<EmployeeData> => {
  const { businesses, employees } = await storedPeople(c);
  const employee = byId(employees, id);
  const month = await monthOf(c, id);
  return {
    ...{ month, employee, business: byId(businesses, employee.businessId) },
    settings: await readSettings(payslipDb(c), id, month),
    ordinary: await ordinaryMonth(payslipDb(c), id, month),
  };
};

export const businessDetail = async (c: Context<AppEnv>, id: string): Promise<BusinessDetail> => {
  const { businesses } = await storedPeople(c);
  const business = byId(businesses, id);
  const month = await monthOf(c, id);
  return { month, business, settings: await readSettings(payslipDb(c), id, month) };
};

// asked: the month of a receipt; without one, that of the next ones to make.
export const pendingData = async (c: Context<AppEnv>, asked?: string): Promise<PendingData> => {
  const { businesses, employees } = await storedPeople(c);
  const names = new Map([
    ...businesses.map(({ id, tradeName, legalName }) => [id, tradeName ?? legalName] as const),
    ...employees.map(({ id, name }) => [id, name] as const),
  ]);
  const month = asked ?? (await nextMonth(c));
  const pending = await listPending(payslipDb(c), month);
  const rows = pending.map((datum) => ({
    ...{ ...datum, ownerName: names.get(datum.ownerId) ?? "Convenio de Empleados de Comercio" },
  }));
  return { month, rows };
};
