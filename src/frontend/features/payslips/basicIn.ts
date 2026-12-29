// RF-RS-21 RF-RS-56: a category's basic pay in a month of the scale; null when the scale does not have that month.
import { type ScaleContent, scaleValues } from "@modules/payslip/shared/scaleContent";
import { valueAt } from "@modules/payslip/shared/valueAt";

export const basicIn = (scale: ScaleContent | null, category: string, month: string): number | null =>
  scale && (valueAt(scaleValues(scale, category, 0)["basic"], month)?.value ?? null);
