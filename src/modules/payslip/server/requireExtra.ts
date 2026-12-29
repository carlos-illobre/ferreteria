// RF-RS-57 RF-RS-62: a voluntary extra is stored for good: before that, it is worked out again for the month it starts in, with
// everything it depends on already confirmed, and any other number, or another pay, is refused.
import type { Month } from "../shared/monthTypes";
import type { Contents } from "../shared/settings";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import { workedExtra } from "./workedExtra";

export const requireExtra = async (
  { db }: PayslipWrite,
  asked: { employeeId: string; from: Month },
  { extra, pay }: Extract<Contents["agreedKind"], { kind: "voluntary" }>,
): Promise<void> => {
  const { lacking, ...worked } = await workedExtra(db, asked);
  if (lacking.length > 0) throw payslipRefusals.pending(lacking);
  if (JSON.stringify(pay) !== JSON.stringify(worked.pay) || worked.extra !== extra)
    throw payslipRefusals.changed();
};
