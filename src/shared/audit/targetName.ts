// The name an entry's target of a kind had when the action was made (ADR-0050 §1.2), for the phrases of the types
// (RF-AU-05): «Le dio el rol Mostrador a usuario1@ejemplo.com»; what to say when the entry has none.
import type { AuditEntrySummary } from "@modules/audit/shared/types";

export const targetName = (entry: AuditEntrySummary, kind: string, none: string): string =>
  entry.targets.find((target) => target.kind === kind)?.name ?? none;
