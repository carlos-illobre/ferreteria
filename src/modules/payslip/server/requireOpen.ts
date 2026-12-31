// RF-RS-12 RF-RS-63: what an issued receipt was worked out on does not change. What is written for a month rules from it until the
// one written for a later month (startedBy): with no receipt issued in between, it changes none, also when a later month has some
// (another business of the same agreement, somebody loaded late).
import type { Kysely } from "kysely";
import type { Month } from "../shared/monthTypes";
import { issuedOf, monthBefore } from "./openMonths";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipTables } from "./tables";

export interface OpenMonths {
  // The month after the last one with an issued receipt of anyone it reaches: of the employee, of all the business's or of everybody's.
  // Null when none is.
  openFrom: Month | null;
}

export interface Written extends OpenMonths {
  ownerId: string;
  from: Month;
  // Since which months the same thing is already written.
  written: readonly Month[];
}

export const requireOpen = async (
  db: Kysely<PayslipTables>,
  { ownerId, from, written, openFrom }: Written,
): Promise<void> => {
  if (openFrom === null || from >= openFrom) return;
  const [next] = written.filter((month) => month > from).toSorted();
  const refusal = payslipRefusals.monthIssued(monthBefore(openFrom));
  if (next === undefined) throw refusal;
  const ruled = issuedOf(db, ownerId).select("id").where("month", ">=", from).where("month", "<", next);
  if (await ruled.executeTakeFirst()) throw refusal;
};
