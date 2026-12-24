// The name an entry's target of a kind had when the action was made (ADR-0050 §1.2), for the phrases of the types
// (RF-AU-05): «Le dio el rol Mostrador a usuario1@ejemplo.com»; what to say when the entry has none.
import type { AuditEntrySummary } from "@modules/audit/shared/types";
import { withoutDirectionMarks } from "@modules/es-ar/shared/withoutDirectionMarks";

// S4 UI-3: without the marks that would turn the rest of the phrase around.
export const targetName = (entry: AuditEntrySummary, kind: string, none: string): string => {
  const name = entry.targets.find((target) => target.kind === kind)?.name;
  return name ? withoutDirectionMarks(name) : none;
};
