// What the data screens of Recibos de sueldo show (CU-26, RF-RS-07, RF-RS-09, RF-RS-59 to RF-RS-61), as the current month reads it.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { listPending } from "@modules/payslip/server/listPending";
import { ordinaryMonth } from "@modules/payslip/server/ordinaryMonth";
import { payslipRefusals } from "@modules/payslip/server/payslipRefusals";
import { readBusinesses, readEmployees } from "@modules/payslip/server/readPeople";
import { readSettings } from "@modules/payslip/server/readSettings";
import type { BusinessDetail, EmployeeData, PendingRow, PeopleData } from "@shared/payslips/types";
import { payslipDb } from "./payslipWrite";

export const monthOf = (c: Context<AppEnv>): string => businessDay(c.var.clock()).slice(0, 7);

const byId = <T extends { id: string }>(rows: readonly T[], id: string): T => {
  const row = rows.find((one) => one.id === id);
  if (!row) throw payslipRefusals.notFound();
  return row;
};

export const peopleData = async (c: Context<AppEnv>): Promise<PeopleData> => ({
  month: monthOf(c),
  businesses: await readBusinesses(payslipDb(c)),
  employees: await readEmployees(payslipDb(c)),
});

export const employeeData = async (c: Context<AppEnv>, id: string): Promise<EmployeeData> => {
  const { month, businesses, employees } = await peopleData(c);
  const employee = byId(employees, id);
  return {
    ...{ month, employee, business: byId(businesses, employee.businessId) },
    settings: await readSettings(payslipDb(c), id, month),
    ordinary: await ordinaryMonth(payslipDb(c), id, month),
  };
};

export const businessDetail = async (c: Context<AppEnv>, id: string): Promise<BusinessDetail> => {
  const { month, businesses } = await peopleData(c);
  const business = byId(businesses, id);
  return { month, business, settings: await readSettings(payslipDb(c), id, month) };
};

export const pendingRows = async (c: Context<AppEnv>): Promise<PendingRow[]> => {
  const { month, businesses, employees } = await peopleData(c);
  const names = new Map([
    ...businesses.map(({ id, tradeName, legalName }) => [id, tradeName ?? legalName] as const),
    ...employees.map(({ id, name }) => [id, name] as const),
  ]);
  const pending = await listPending(payslipDb(c), month);
  return pending.map((datum) => ({
    ...{ ...datum, ownerName: names.get(datum.ownerId) ?? "Convenio de Empleados de Comercio" },
  }));
};
