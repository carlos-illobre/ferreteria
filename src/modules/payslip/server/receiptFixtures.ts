// Only for tests: December's receipt of the invented employee, taken as far as a test needs.
import type { Kysely } from "kysely";
import type { MonthNews } from "../shared/monthTypes";
import type { ReceiptDetail } from "../shared/receiptViews";
import { approveReceipt } from "./approveReceipt";
import { issueReceipt } from "./issueReceipt";
import { makeReceipts } from "./makeReceipts";
import { sendToReview } from "./moveReceipt";
import { inWrite, payrollDb } from "./payrollFixtures";
import type { PayslipWrite } from "./payslipWrite";
import { readReceipt } from "./readReceipts";
import type { PayslipTables } from "./tables";

// The start of the next month, when December's are made.
export const today = "2027-01-04";
export const january = { now: "2027-01-04T12:00:00.000Z" };
export const payment = {
  paidOn: "2027-01-04",
  lastDeposit: { on: "2026-12-10", month: "2026-11" },
};
export const quietNews: MonthNews = {
  ...{ absences: 0, extraMinutes50: 0, extraMinutes100: 0, minutesAboveDay: 0, holidays: 0, holidaysOff: 0 },
};

export interface Bench {
  db: Kysely<PayslipTables>;
  // Runs an operation in January, as «user-ana».
  run: <T>(operation: (write: PayslipWrite) => Promise<T>) => Promise<T>;
  make: (month?: string, employeeId?: string) => Promise<string[]>;
  read: (id: string) => Promise<ReceiptDetail>;
  // Runs a step from the version that is stored.
  step: <T>(
    id: string,
    operation: (write: PayslipWrite, asked: { id: string; seen: number }) => Promise<T>,
  ) => Promise<T>;
  // Takes a draft, or a new receipt of a month, to issued.
  finish: (id: string) => Promise<void>;
  issue: (month?: string) => Promise<string>;
}

export const benchOn = (db: Kysely<PayslipTables>): Bench => {
  let made = 0;
  const run: Bench["run"] = (operation) => inWrite(db, operation, january);
  const newId = (): string => `r${(made += 1)}`;
  const make: Bench["make"] = (month = "2026-12", employeeId) =>
    run((write) =>
      makeReceipts(write, { month, ...(employeeId ? { employeeId } : {}) }, { today: "2027-03-31", newId }),
    );
  const read: Bench["read"] = (id) => readReceipt(db, id);
  const step: Bench["step"] = async (id, operation) => {
    const { version: seen } = await read(id);
    return run((write) => operation(write, { id, seen }));
  };
  const finish: Bench["finish"] = async (id) => {
    await step(id, sendToReview);
    await step(id, approveReceipt);
    await step(id, (write, asked) => issueReceipt(write, { ...asked, payment }, { today }));
  };
  const issue: Bench["issue"] = async (month) => {
    const id = String((await make(month))[0]);
    await finish(id);
    return id;
  };
  return { db, run, make, read, step, finish, issue };
};

export const receiptBench = async ({ isSettled = true } = {}): Promise<Bench> =>
  benchOn(await payrollDb({ isSettled }));
