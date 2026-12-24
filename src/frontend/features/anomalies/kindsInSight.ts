// CU-03 RF-AN-01 RF-AN-04: which kinds get a chip of their own and which go under «Más», so the chips fit in one row.
import type { AnomalyKind } from "@shared/anomalies/types";

export interface KindsInSight {
  shown: AnomalyKind[];
  more: AnomalyKind[];
}

// Up to this many kinds have a chip; with more, the first ones in their usual order keep theirs, whatever they count.
export const kindChips = 4;

// The kinds with open anomalies come in their usual order; the chosen one always has its chip, in place of the last.
export const kindsInSight = (open: { kind: AnomalyKind }[], chosen: AnomalyKind | "all"): KindsInSight => {
  const all = open.map(({ kind }) => kind);
  if (all.length <= kindChips + 1) return { shown: all, more: [] };
  const first = all.slice(0, kindChips);
  const kept =
    chosen === "all" || first.includes(chosen) ? first : [...first.slice(0, kindChips - 1), chosen];
  return {
    shown: all.filter((kind) => kept.includes(kind)),
    more: all.filter((kind) => !kept.includes(kind)),
  };
};
