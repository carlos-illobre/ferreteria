// CU-03 RF-AN-01
import type { JSX } from "preact";
import { Tile } from "@modules/ui-kit/client/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import { anomalyKinds } from "../anomalyKinds";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./AnomalyHead.module.css";

// The kind's tile, what happened and what it is about, on top of an open anomaly.
export const AnomalyHead = ({ anomaly }: { anomaly: Anomaly }): JSX.Element => {
  const look = anomalyKinds[anomaly.kind];
  return (
    <div class={styles.head}>
      <Tile icon={look.icon} tone={look.tile} size="lg" iconSize="l" />
      <div>
        <h2 class={`${text.section} ${styles.title}`}>{anomaly.title}</h2>
        <div class={text.quiet}>{anomaly.what}</div>
      </div>
    </div>
  );
};
