// CU-03 RF-AN-01
import type { JSX } from "preact";
import { ChipGroup, type ChipGroupOption } from "@lib/ui/index";
import type { AnomalyKind } from "@shared/anomalies/types";
import { anomalyKinds } from "../anomalyKinds";
import type { AnomalyKindFilter } from "../createAnomalies";
import { useAnomalies } from "../useAnomalies";

// «Todas» and one chip per kind that has open anomalies, each with how many are open
// (anomalies.html renderChips). The chosen one stays even when its last one is reviewed.
export const KindChips = (): JSX.Element => {
  const store = useAnomalies();
  const open = store.items.value.filter((anomaly) => !anomaly.review);
  const options: ChipGroupOption<AnomalyKindFilter>[] = [
    { value: "all", label: "Todas", count: open.length, isKept: true },
    ...(Object.keys(anomalyKinds) as AnomalyKind[]).map((kind) => ({
      value: kind,
      label: anomalyKinds[kind].label,
      count: open.filter((anomaly) => anomaly.kind === kind).length,
    })),
  ];
  return (
    <ChipGroup options={options} value={store.kind.value} label="Tipo" hidesEmpty onChange={store.pickKind} />
  );
};
