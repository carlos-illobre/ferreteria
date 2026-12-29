// The refusals the module's operations share.
import { PayslipError } from "./payslipError";

const notFound = (): PayslipError => new PayslipError(404, "payslip_not_found", "It is not there.");
const changed = (): PayslipError =>
  new PayslipError(409, "payslip_changed", "Someone changed it since it was opened.");
const invalid = (): PayslipError =>
  new PayslipError(400, "payslip_invalid_value", "A value is missing or cannot be used.");
const taxIdTaken = (): PayslipError =>
  new PayslipError(409, "payslip_tax_id_taken", "Another one already has that tax id.");

export const payslipRefusals = { notFound, changed, invalid, taxIdTaken };
