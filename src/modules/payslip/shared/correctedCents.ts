// RF-RS-26: what a corrected line counts for in what depends on it. The amount written is this month's; a line that needs a whole
// month or a full week takes it in the same proportion.
import { timeShare } from "./formShares";
import type { Measure, MonthFacts } from "./monthTypes";
import { shareOf } from "./shareOf";

interface Amounts {
  // What was worked out under the measure, and as paid this month.
  calculated: number;
  paid: number;
  written: number;
}

export const correctedCents = (facts: MonthFacts, measure: Measure, amounts: Amounts): number => {
  const { calculated, paid, written } = amounts;
  if (calculated === paid) return written;
  const asMeasured = timeShare(facts, measure).part;
  return shareOf(written, asMeasured, timeShare(facts, { isFullTime: false, isWholeMonth: false }).part);
};
