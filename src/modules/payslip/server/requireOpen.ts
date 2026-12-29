// RF-RS-12 RF-RS-63: what an issued receipt was worked out on does not change.
import type { Month } from "../shared/monthTypes";
import { monthBefore } from "./openMonths";
import { payslipRefusals } from "./payslipRefusals";

export interface OpenMonths {
  // The month after the last one with an issued receipt of anyone it reaches: of the employee, of all the business's or of everybody's.
  // Never the first gap: a later month may be issued. Null when none is.
  openFrom: Month | null;
}

export const requireOpen = (from: Month, openFrom: Month | null): void => {
  if (openFrom !== null && from < openFrom) throw payslipRefusals.monthIssued(monthBefore(openFrom));
};
