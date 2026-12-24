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
export const KindChips = (): JSX.Element => {
  const store = useAnomalies();
  const open = store.items.value.filter((anomaly) => !anomaly.review);
  const chosen = store.kind.value;
  const counts = (Object.keys(anomalyKinds) as AnomalyKind[])
    .map((kind) => ({ kind, count: open.filter((anomaly) => anomaly.kind === kind).length }))
    .filter(({ kind, count }) => count > 0 || kind === chosen);
  const { shown, more } = kindsInSight(counts, chosen);
  const countOf = (kind: AnomalyKind): number => counts.find((one) => one.kind === kind)?.count ?? 0;
  const options: ChipGroupOption<AnomalyKindFilter>[] = [
    { value: "all", label: "Todas", count: open.length },
    ...shown.map((kind) => ({ value: kind, label: anomalyKinds[kind].label, count: countOf(kind) })),
  ];
  return (
    <div class={styles.kinds}>
      <ChipGroup
        options={options}
        value={chosen}
        label="Tipo"
        class={styles.group}
        onChange={store.pickKind}
      />
      {more.length > 0 && (
        <MoreKinds kinds={more.map((kind) => ({ kind, count: countOf(kind) }))} onPick={store.pickKind} />
      )}
    </div>
  );
};
