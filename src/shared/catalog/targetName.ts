// RF-AU-05, ADR-0050 §1.1 and §1.2: the name an entry kept of whom or what it touched, for its type's phrase; the
// words given when it has none of that kind (a product's or an order's name is no personal data, so it is kept).
import type { AuditEntrySummary } from "@modules/audit/shared/types";

export const targetName = (entry: AuditEntrySummary, kind: string, otherwise: string): string =>
  entry.targets.find((target) => target.kind === kind)?.name ?? otherwise;
