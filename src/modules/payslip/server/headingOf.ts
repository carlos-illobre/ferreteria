// RF-RS-07 RF-RS-32 RF-RS-33: the texts of a receipt's sheet, from the business, the employee and the data of the month.
import type { Selectable } from "kysely";
import { fullYears } from "../shared/fullYears";
import type { MonthFacts } from "../shared/monthTypes";
import type { Payment } from "../shared/receiptSchemas";
import type { SheetHeading } from "./sheetOf";
import type { PayslipTables } from "./tables";

const monthNames = [
  ...["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio"],
  ...["Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"],
];
const dayText = (day: string): string => day.split("-").toReversed().join("/");
const monthText = (month: string): string => `${month.slice(5)}/${month.slice(0, 4)}`;
const hoursText = (hours: number): string => `${String(hours).replace(".", ",")} horas por semana`;
const yearsText = (years: number): string => (years === 1 ? "1 año" : `${years} años`);
// Not written yet, on a draft.
const none = "—";

// As the sheet says it, with its eight figures.
export const numberText = (number: number): string => String(number).padStart(8, "0");

export interface HeadingFacts {
  business: Selectable<PayslipTables["payslip_business"]>;
  employee: Selectable<PayslipTables["payslip_employee"]>;
  // The category's name, as the agreement says it.
  category: string;
  // Of the last deposit.
  bank: string | null;
  facts: MonthFacts;
}

// What is known of the heading before issuing: it is seen and approved with the lines.
export type SeenHeading = Omit<SheetHeading, "number" | "issuedOn" | "paidOn" | "lastDeposit"> & {
  bank: string | null;
};
export interface Issuing {
  number: number;
  on: string;
  payment: Payment;
}

export const headingOf = ({ business, employee, category, bank, facts }: HeadingFacts): SeenHeading => {
  const { month, employment } = facts;
  return {
    ...{ paidAt: business.payment_place ?? business.address, bank },
    business: {
      ...{ tradeName: business.trade_name, legalName: business.legal_name },
      ...{ taxId: business.tax_id, address: business.address },
    },
    employee: {
      ...{ name: employee.name, taxId: employee.tax_id, file: employee.file },
      startedOn: dayText(employee.started_on),
      seniority: yearsText(fullYears(employment.seniorityFrom, month)),
      category: `${category} · Empleados de Comercio, CCT 130/75`,
      hours: hoursText(employment.hours),
    },
    ...{ month: String(monthNames[Number(month.slice(5)) - 1]), year: month.slice(0, 4) },
  };
};

// The whole one: with what issuing adds, or as a draft.
export const wholeHeading = ({ bank, ...heading }: SeenHeading, issuing: Issuing | null): SheetHeading => {
  if (!issuing) return { ...heading, number: null, issuedOn: null, paidOn: none, lastDeposit: none };
  const { paidOn, lastDeposit } = issuing.payment;
  return {
    ...heading,
    ...{ number: numberText(issuing.number), issuedOn: dayText(issuing.on), paidOn: dayText(paidOn) },
    lastDeposit: `${dayText(lastDeposit.on)} · período ${monthText(lastDeposit.month)} · ${bank}`,
  };
};
