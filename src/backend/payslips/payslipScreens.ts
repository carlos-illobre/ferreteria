// What the data screens of Recibos de sueldo show (CU-26, RF-RS-07, RF-RS-09, RF-RS-59 to RF-RS-61, RF-RS-63).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { listPending } from "@modules/payslip/server/listPending";
import { firstOpenOf } from "@modules/payslip/server/openMonths";
import { ordinaryMonth } from "@modules/payslip/server/ordinaryMonth";
import { payslipRefusals } from "@modules/payslip/server/payslipRefusals";
import { readBusinesses, readEmployees } from "@modules/payslip/server/readPeople";
import { readPhones } from "@modules/payslip/server/readPhones";
import { readReceipt, readReceipts } from "@modules/payslip/server/readReceipts";
import { readRecord } from "@modules/payslip/server/readRecord";
import { readScale } from "@modules/payslip/server/readScale";
import { readSettings } from "@modules/payslip/server/readSettings";
import { monthsToMake } from "@modules/payslip/server/waitingIn";
import { agreementId } from "@modules/payslip/shared/agreementId";
import type { StoredBusiness, StoredEmployee } from "@modules/payslip/shared/payrollViews";
import { readerFor } from "@modules/payslip/shared/settingReader";
import type { Contents } from "@modules/payslip/shared/settings";
import type {
  BusinessDetail,
  EmployeeData,
  EmployeeRow,
  PendingRow,
  PeopleData,
  ReceiptData,
  ReceiptsData,
  ScaleData,
} from "@shared/payslips/types";
import { lastMails, receiptMailOf } from "./receiptMails";
import { payslipDb } from "./payslipWrite";

// While nobody says a business's first month, the one it is.
const orThis = (c: Context<AppEnv>, month: string | null): string =>
  month ?? businessDay(c.var.clock()).slice(0, 7);
// RF-RS-63: what is filled in of somebody, or of a business, is read and written from their first month without a receipt.
const monthOf = async (c: Context<AppEnv>, ownerId: string): Promise<string> =>
  orThis(c, await firstOpenOf(payslipDb(c), ownerId));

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

const rowOf = async (c: Context<AppEnv>, employee: StoredEmployee): Promise<EmployeeRow> => {
  const [db, month] = [payslipDb(c), await monthOf(c, employee.id)];
  const read = readerFor(await readRecord(db, employee.id), month);
  const week = read("hours").content as Contents["hours"];
  return {
    ...{ ...employee, category: String(read("category").content), hours: week.hours },
    ordinary: await ordinaryMonth(db, employee.id, month),
  };
};

export const peopleData = async (c: Context<AppEnv>): Promise<PeopleData> => {
  const { employees, businesses } = await storedPeople(c);
  const rows = await Promise.all(employees.map((employee) => rowOf(c, employee)));
  return { businesses, employees: rows };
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
    phones: await readPhones(payslipDb(c), id),
  };
};

export const businessDetail = async (c: Context<AppEnv>, id: string): Promise<BusinessDetail> => {
  const { businesses } = await storedPeople(c);
  const business = byId(businesses, id);
  const month = await monthOf(c, id);
  return { month, business, settings: await readSettings(payslipDb(c), id, month) };
};

// asked: the month of a receipt; without one, each employee in the first they have none of.
export const pendingRows = async (c: Context<AppEnv>, asked?: string): Promise<PendingRow[]> => {
  const { businesses, employees } = await storedPeople(c);
  const names = new Map([
    ...businesses.map(({ id, tradeName, legalName }) => [id, tradeName ?? legalName] as const),
    ...employees.map(({ id, name }) => [id, name] as const),
  ]);
  const pending = await listPending(payslipDb(c), { month: asked, today: orThis(c, null) });
  return pending.map((datum) => ({
    ...{ ...datum, ownerName: names.get(datum.ownerId) ?? "Convenio de Empleados de Comercio" },
  }));
};

export const receiptsData = async (c: Context<AppEnv>): Promise<ReceiptsData> => {
  const db = payslipDb(c);
  const names = new Map((await readBusinesses(db)).map((one) => [one.id, one.tradeName ?? one.legalName]));
  const receipts = await readReceipts(db);
  const mails = await lastMails(c);
  return {
    toMake: await monthsToMake(db, businessDay(c.var.clock())),
    receipts: receipts.map((row) => ({
      ...row,
      businessName: String(names.get(row.businessId)),
      mail: mails.get(row.id) ?? null,
    })),
  };
};

export const receiptData = async (c: Context<AppEnv>, id: string): Promise<ReceiptData> => ({
  ...(await readReceipt(payslipDb(c), id)),
  today: businessDay(c.var.clock()),
  mail: await receiptMailOf(c, id),
});
