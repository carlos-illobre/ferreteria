// The refusals the module's operations share.
import { PayslipError } from "./payslipError";

const notFound = (): PayslipError => new PayslipError(404, "payslip_not_found", "It is not there.");
const changed = (): PayslipError =>
  new PayslipError(409, "payslip_changed", "Someone changed it since it was opened.");
const invalid = (): PayslipError =>
  new PayslipError(400, "payslip_invalid_value", "A value is missing or cannot be used.");
const taxIdTaken = (): PayslipError =>
  new PayslipError(409, "payslip_tax_id_taken", "Another one already has that tax id.");

const emailApart = (): PayslipError =>
  new PayslipError(409, "payslip_email_apart", "The mail is changed on its own.");

// Its message names each datum, never its value.
const pending = (data: readonly string[]): PayslipError =>
  new PayslipError(409, "payslip_pending", `Still missing or not confirmed: ${data.join(", ")}.`);
const impossible = (): PayslipError =>
  new PayslipError(409, "payslip_impossible", "Something in the month cannot be true.");
const belowZero = (): PayslipError =>
  new PayslipError(409, "payslip_net_below_zero", "The deductions are more than the pay.");

const monthIssued = (): PayslipError =>
  new PayslipError(409, "payslip_month_issued", "That month already has an issued receipt.");

export const payslipRefusals = {
  ...{ notFound, changed, invalid, taxIdTaken, monthIssued, emailApart },
  ...{ pending, impossible, belowZero },
};
