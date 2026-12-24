// CU-03 RF-AN-01 RF-AN-04
import type { JSX } from "preact";
import { ChipGroup, type ChipGroupOption } from "@modules/ui-kit/client/ui/index";
import type { AnomalyKind } from "@shared/anomalies/types";
import { anomalyKinds } from "../anomalyKinds";
import type { AnomalyKindFilter } from "../createAnomalies";
import { kindsInSight } from "../kindsInSight";
import { useAnomalies } from "../useAnomalies";
import { MoreKinds } from "./MoreKinds";
import styles from "./KindChips.module.css";

// «Todas» and a chip for each kind with open anomalies, each with how many are open; when they would not fit in one
// row, the first ones keep theirs and the rest go under «Más». The chosen one stays even when its last one is reviewed.
// The counts are the server's, over the whole set (S5 SRV-10), not only the page loaded.
export const KindChips = (): JSX.Element => {
  const store = useAnomalies();
  const open = store.open.value;
  const chosen = store.kind.value;
  const counts = (Object.keys(anomalyKinds) as AnomalyKind[])
    .map((kind) => ({ kind, count: open[kind] ?? 0 }))
    .filter(({ kind, count }) => count > 0 || kind === chosen);
  const { shown, more } = kindsInSight(counts, chosen);
  const countOf = (kind: AnomalyKind): number => counts.find((one) => one.kind === kind)?.count ?? 0;
  const options: ChipGroupOption<AnomalyKindFilter>[] = [
    { value: "all", label: "Todas", count: counts.reduce((sum, { count }) => sum + count, 0) },
    ...shown.map((kind) => ({ value: kind, label: anomalyKinds[kind].label, count: countOf(kind) })),
  ];
  return (
    <div class={styles.kinds}>
      <ChipGroup
        options={options}
        value={chosen}
        label="Tipo"
        class={styles.group}
        onChange={(kind) => void store.pickKind(kind)}
      />
      {more.length > 0 && (
        <MoreKinds
          kinds={more.map((kind) => ({ kind, count: countOf(kind) }))}
          onPick={(kind) => void store.pickKind(kind)}
        />
      )}
    </div>
  );
};
