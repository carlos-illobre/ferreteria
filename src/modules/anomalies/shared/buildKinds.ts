// Every kind of anomaly of the host, by id (ADR-0052 §1, §7, RF-AN-04): its own and the module's generic ones,
// joined once at start. It throws on a repeated id or a kind without a permission to see or review it, so a host
// that builds it at start does not start.
import type { AnomalyKindDeclaration, AnomalyKindId, AnomalyKinds } from "./types";

const check = (kind: AnomalyKindDeclaration, kinds: ReadonlyMap<AnomalyKindId, unknown>): void => {
  if (kinds.has(kind.id)) throw new Error(`Anomaly kind ${kind.id} is declared twice.`);
  if (!kind.seeWith.trim() || !kind.reviewWith.trim())
    throw new Error(`Anomaly kind ${kind.id} needs a permission to see it and one to review it.`);
};

export const buildKinds = (
  hostKinds: readonly AnomalyKindDeclaration[],
  generic: readonly AnomalyKindDeclaration[],
): AnomalyKinds => {
  const kinds = new Map<AnomalyKindId, AnomalyKindDeclaration>();
  for (const kind of [...hostKinds, ...generic]) {
    check(kind, kinds);
    kinds.set(kind.id, kind);
  }
  return kinds;
};
