// CU-26 ADR-0061 §4: whether a receipt would come out other than as it was worked out and seen. Where a value was read does not count:
// confirming what was proposed changes no amount.
import type { ReceiptLine } from "../shared/receiptViews";
import type { WorkedReceipt } from "./workReceipt";

const seen = (lines: readonly ReceiptLine[] | null): string =>
  JSON.stringify(lines && lines.map((line) => ({ ...line, source: null })));

export const isOutdated = (worked: string | null, { lines }: WorkedReceipt): boolean =>
  seen(worked === null ? null : (JSON.parse(worked) as ReceiptLine[])) !== seen(lines);
