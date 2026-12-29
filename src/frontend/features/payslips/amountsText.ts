// RF-RS-21: the amounts of a row, one for each month, as a sheet copies them.
import { formatCents } from "./formatCents";

export const amountsText = (cents: readonly number[]): string =>
  cents.map((one) => formatCents(one, { isShort: true }).slice(2)).join("\t");
