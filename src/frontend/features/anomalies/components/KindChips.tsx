// CU-03 RF-AN-01
import type { JSX } from "preact";
import { Chip } from "@lib/ui/index";
import type { AnomalyKind } from "@shared/anomalies/types";
import { anomalyKinds } from "../anomalyKinds";
import type { KindFilter } from "../createAnomalies";
import { useAnomalies } from "../useAnomalies";
import styles from "./AnomaliesDesktop.module.css";

// «Todas» and one chip per kind that has open anomalies, each with how many are open
// (anomalies.html renderChips). The chosen one stays even when its last one is reviewed.
export const KindChips = (): JSX.Element => {
  const store = useAnomalies();
  const open = store.items.value.filter((anomaly) => !anomaly.review);
  const kinds = (Object.keys(anomalyKinds) as AnomalyKind[]).filter(
    (kind) => kind === store.kind.value || open.some((anomaly) => anomaly.kind === kind),
  );
  const chips: [KindFilter, string, number][] = [
    ["all", "Todas", open.length],
    ...kinds.map((kind): [KindFilter, string, number] => [
      kind,
      anomalyKinds[kind].label,
      open.filter((anomaly) => anomaly.kind === kind).length,
    ]),
  ];
  return (
    <div class={styles.chips}>
      {chips.map(([kind, label, count]) => (
        <Chip
          key={kind}
          isSelected={store.kind.value === kind}
          count={count}
          onClick={() => store.pickKind(kind)}
        >
          {label}
        </Chip>
      ))}
    </div>
  );
};
