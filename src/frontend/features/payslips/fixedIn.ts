// RF-RS-20: the sums the scale adds to every basic pay in a month, without contributions.
import { type ScaleContent, scaleValues } from "@modules/payslip/shared/scaleContent";
import { valueAt } from "@modules/payslip/shared/valueAt";

export const fixedIn = (scale: ScaleContent, month: string): number => {
  const values = scaleValues(scale, "", 0);
  return ["raise", "recovery"].reduce((sum, id) => sum + Number(valueAt(values[id], month)?.value), 0);
};
