// RF-RS-20 RF-RS-22: the value that counts in a month: the newest that has started and not ended. None: null, never a
// value of another month.
import type { DatedValue, Month } from "./monthTypes";

export const valueAt = (values: readonly DatedValue[] | undefined, month: Month): DatedValue | null =>
  (values ?? [])
    .filter(({ from, until }) => from <= month && (until === null || month <= until))
    .reduce<DatedValue | null>((newest, one) => (newest && newest.from >= one.from ? newest : one), null);
