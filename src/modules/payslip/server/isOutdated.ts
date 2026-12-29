// CU-26 ADR-0061 §4: whether a receipt would come out other than as it was worked out and seen: its lines, or who it is of and what its
// sheet says of them. Where a value was read does not count: confirming what was proposed changes no amount.
import type { SeenReceipt } from "./workReceipt";

const seen = ({ lines, heading }: SeenReceipt): string =>
  JSON.stringify([lines && lines.map((line) => ({ ...line, source: null })), heading]);

export const isOutdated = (worked: string, now: SeenReceipt): boolean =>
  seen(JSON.parse(worked) as SeenReceipt) !== seen(now);
