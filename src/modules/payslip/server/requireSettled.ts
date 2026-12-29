// RF-RS-04 RF-RS-62: approving and issuing go through here: with a single datum missing or not confirmed, neither happens.
import type { SettledMonth } from "../shared/settleMonth";
import { PayslipError } from "./payslipError";

export const requireSettled = (settled: SettledMonth): SettledMonth => {
  if (settled.pending.length > 0) {
    throw new PayslipError(409, "payslip_pending", "Something is still missing or not confirmed.");
  }
  return settled;
};
