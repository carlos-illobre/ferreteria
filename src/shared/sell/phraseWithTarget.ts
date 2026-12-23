// A type's phrase with the name a target of one kind had then, starting low as inside a sentence («Anuló la venta de
// $ 1.500»; ADR-0050 §1.1), or the phrase without it when the entry has none (a refused action touched nothing).
import type { AuditEntrySummary } from "@modules/audit/shared/types";

export interface TargetPhrase {
  named: (name: string) => string;
  unnamed: string;
}

export const phraseWithTarget = (entry: AuditEntrySummary, kind: string, phrase: TargetPhrase): string => {
  const name = entry.targets.find((target) => target.kind === kind)?.name;
  return name ? phrase.named(`${name.charAt(0).toLowerCase()}${name.slice(1)}`) : phrase.unnamed;
};
