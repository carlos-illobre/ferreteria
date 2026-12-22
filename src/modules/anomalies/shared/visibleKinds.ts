// Who sees and who reviews what (ADR-0052 §1, RF-AN-04): a person sees the kinds whose seeWith they hold. seersOf
// and reviewersOf list every permission that sees or reviews some kind, for the host's guards and its menu (a
// screen shows for whoever holds any of them).
import type { AnomalyKindDeclaration, AnomalyKinds, AnomalyViewer } from "./types";

export const visibleKinds = (
  kinds: AnomalyKinds,
  viewer: Pick<AnomalyViewer, "can">,
): AnomalyKindDeclaration[] => [...kinds.values()].filter((kind) => viewer.can(kind.seeWith));

export const seersOf = (kinds: AnomalyKinds): string[] => [
  ...new Set([...kinds.values()].map((kind) => kind.seeWith)),
];

export const reviewersOf = (kinds: AnomalyKinds): string[] => [
  ...new Set([...kinds.values()].map((kind) => kind.reviewWith)),
];
