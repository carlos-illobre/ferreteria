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

// Its message names the last month issued («2026-12»), which the screens read to say which receipt to void first.
const monthIssued = (month: string): PayslipError =>
  new PayslipError(409, "payslip_month_issued", `The receipts are issued up to ${month}.`);

const firstMonthFixed = (): PayslipError =>
  new PayslipError(409, "payslip_first_month_fixed", "It already has issued receipts.");

const wrongStep = (): PayslipError =>
  new PayslipError(409, "payslip_wrong_step", "That cannot be done in the state it is in.");
const outdated = (): PayslipError =>
  new PayslipError(409, "payslip_outdated", "The data changed since it was worked out.");
const dayOut = (): PayslipError =>
  new PayslipError(409, "payslip_day_out", "That day has not come yet, or is before the receipt.");
const monthOut = (): PayslipError =>
  new PayslipError(409, "payslip_month_out", "That month has no receipts here.");
const hasReceipts = (): PayslipError =>
  new PayslipError(409, "payslip_has_receipts", "There are issued receipts of it.");

const noPhone = (): PayslipError =>
  new PayslipError(409, "payslip_no_phone", "They have no phone linked to open it with.");
const tooManyPhones = (): PayslipError =>
  new PayslipError(409, "payslip_too_many_phones", "They already have as many phones as they may.");

export const payslipRefusals = {
  ...{ notFound, changed, invalid, taxIdTaken, monthIssued, firstMonthFixed, emailApart },
  ...{ pending, impossible, belowZero },
  ...{ wrongStep, outdated, dayOut, monthOut, hasReceipts, tooManyPhones, noPhone },
};
