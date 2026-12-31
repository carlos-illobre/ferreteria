// The invented receipts of the mocks (CU-26), kept while the page is open; the ones not issued are worked out by the module's own sums.
import { askedAmounts, askedNews, strayAmounts } from "@modules/payslip/shared/askedMonth";
import { hasHighDeductions } from "@modules/payslip/shared/hasHighDeductions";
import { howText } from "@modules/payslip/shared/howText";
import type { MonthNews } from "@modules/payslip/shared/monthTypes";
import type { Corrections, ReceiptRow } from "@modules/payslip/shared/receiptViews";
import { categoryFrom } from "@modules/payslip/shared/settledValues";
import { type MonthAmounts, settleMonth } from "@modules/payslip/shared/settleMonth";
import { readerFor } from "@modules/payslip/shared/settingReader";
import { totalsOf } from "@modules/payslip/shared/totalsOf";
import { unitText } from "@modules/payslip/shared/unitText";
import { withIncomeTax } from "@modules/payslip/shared/withIncomeTax";
import { mailUses } from "@shared/mail/mailUses";
import type { ReceiptData, ReceiptMail } from "@shared/payslips/types";
import type { StoredEmployee } from "@modules/payslip/shared/payrollViews";
import { payroll, recordOf } from "./payroll";
import { phonesOf } from "./phones";

export interface MockReceipt {
  id: string;
  employeeId: string;
  month: string;
  status: ReceiptRow["status"];
  version: number;
  news: MonthNews;
  amounts: MonthAmounts;
  corrections: Corrections;
  number: string | null;
  issuedOn: string | null;
  signedOn: string | null;
  voidReason?: string;
  // When each mail went out, the last one first.
  mailedAt?: string[];
  // The number of the one it takes the place of.
  replaces?: string;
  // Of a month before the invented data: only what the list says.
  net?: number;
}

const quiet: MonthNews = {
  ...{
    absences: 0,
    extraMinutes50: 0,
    extraMinutes100: 0,
    minutesAboveDay: 0,
    holidays: 0,
    holidaysOff: 0,
    vacationDays: 0,
  },
};
export const newReceipt = (id: string, employeeId: string, more: Partial<MockReceipt>): MockReceipt => ({
  ...{ id, employeeId, month: "2026-12", status: "draft", version: 1, news: quiet, amounts: { bonus: 0 } },
  ...{ corrections: {}, number: null, issuedOn: null, signedOn: null, ...more },
});
const past = (employeeId: string, number: string, more: Partial<MockReceipt>): MockReceipt =>
  newReceipt(`${employeeId}-${number}`, employeeId, {
    ...{ month: "2026-11", status: "issued", number: `000000${number}`, issuedOn: "2026-12-02", ...more },
  });

const mailedAt = ["2026-12-02T13:40:00.000Z"];

export const receipts: { all: MockReceipt[] } = {
  all: [
    newReceipt("ana-12", "ana", { status: "issued", number: "00000012", issuedOn: "2027-01-04" }),
    newReceipt("bruno-12", "bruno", { status: "review", news: { ...quiet, extraMinutes50: 360 } }),
    newReceipt("carla-12", "carla", { news: { ...quiet, absences: 1 } }),
    past("ana", "11", { mailedAt, signedOn: "2026-12-03", net: 128_004_517 }),
    past("bruno", "10", { mailedAt, net: 190_000_000 }),
    past("carla", "09", { mailedAt, signedOn: "2026-12-03", replaces: "00000008", net: 61_244_530 }),
    past("carla", "08", { status: "voided", voidReason: "La fecha de pago estaba mal", net: 66_120_015 }),
  ],
};

const centsOf = (corrections: Corrections): Record<string, number> =>
  Object.fromEntries(Object.entries(corrections).map(([line, { cents }]) => [line, cents]));

// The day it is in the mocks, when December's are issued.
export const today = "2027-01-04";
const numbers = (): number[] => receipts.all.map(({ number }) => Number(number));
export const nextNumber = (): string => String(Math.max(...numbers()) + 1).padStart(8, "0");
export const isMade = (employeeId: string, month: string): boolean =>
  receipts.all.some((one) => one.employeeId === employeeId && one.month === month && one.status !== "voided");

const nameOf = (id: string): string =>
  (payroll.employees.find((employee) => employee.id === id) as StoredEmployee).name;

const mailOf = (
  { id, month, employeeId }: MockReceipt,
  { to, mailedAt }: { to: string | null; mailedAt: string[] },
): ReceiptMail => {
  const params = {
    ...{ month, business: "El Tornillo Contento", employee: nameOf(employeeId) },
    ...{ link: "https://ejemplo.com/recibo#…", until: "2027-02-03" },
  };
  const { payslip: use } = mailUses;
  const subject = use.subject(params);
  const sent = mailedAt.map((at, index) => ({
    ...{ subject, attachmentName: null, id: at, targetId: id, state: "sent" as const, failure: null },
    ...{ to: to ?? "", askedAt: at, endedAt: at },
    link: {
      state: index === 0 ? ("live" as const) : ("ended" as const),
      expiresAt: "2027-02-04T02:59:59.999Z",
      // November's were opened.
      openedAt: month === "2026-11" ? "2026-12-02T23:15:00.000Z" : null,
    },
  }));
  const hasPhone = phonesOf(employeeId).length > 0;
  return { subject, to, isReady: true, hasPhone, text: use.text(params), sent };
};

export const detailOf = (receipt: MockReceipt): ReceiptData => {
  const { net: fixedNet, employeeId, month, news, amounts, corrections, mailedAt = [], ...row } = receipt;
  const employee = payroll.employees.find(({ id }) => id === employeeId) as StoredEmployee;
  const record = recordOf(employee);
  const settled = settleMonth(record, { month, news, amounts, corrections: centsOf(corrections) });
  const { facts } = settled;
  const { lines, missing, problems } = withIncomeTax(facts);
  const category = categoryFrom(readerFor(record, month)).name;
  const said =
    lines &&
    lines.map((line) => ({
      ...{ ...line, unit: unitText(facts, line), how: howText({ facts, line, category }) },
    }));
  const isOpen = row.number === null;
  const totals = said && totalsOf(said);
  return {
    ...{ ...row, employeeId, month, news, amounts, corrections, totals, lines: said },
    ...{ employeeName: employee.name, businessId: employee.businessId, replaces: receipt.replaces ?? null },
    ...{ net: fixedNet ?? totals?.net ?? null, isOutdated: false },
    ...{ voidReason: receipt.voidReason ?? null, today },
    mail: row.number === null ? null : mailOf(receipt, { to: employee.email, mailedAt }),
    nextNumber: row.status === "approved" ? nextNumber() : null,
    canMakeAnother: row.status === "voided" && !isMade(employeeId, month),
    pending: isOpen ? settled.pending.map(({ setting }) => setting) : [],
    ...{ missing: missing ?? [], problems: problems ?? [] },
    askedNews: isOpen ? askedNews(facts) : [],
    askedAmounts: isOpen ? askedAmounts(facts, { amounts, missing: missing ?? [] }) : [],
    strayAmounts: isOpen ? strayAmounts(facts, amounts) : [],
    hasHighDeductions: said !== null && hasHighDeductions(said, facts.concepts),
  };
};
