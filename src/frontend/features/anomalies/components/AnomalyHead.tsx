// CU-03 RF-AN-01 RF-AN-06 S5 UI-3 UI-4
import type { JSX } from "preact";
import { ForeignText, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import { anomalyKinds } from "../anomalyKinds";
import { repeatsText } from "../repeatsText";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./AnomalyHead.module.css";

// The kind's tile, what happened and what it is about, on top of an open anomaly; how many times, when it repeats.
export const AnomalyHead = ({ anomaly }: { anomaly: Anomaly }): JSX.Element => {
  const look = anomalyKinds[anomaly.kind];
  return (
    <div class={styles.head}>
      <Tile icon={look.icon} tone={look.tile} size="lg" iconSize="l" />
      <div class={styles.words}>
        <h2 class={`${text.section} ${styles.title}`}>
          <ForeignText>{anomaly.title}</ForeignText>
        </h2>
        <ForeignText class={`${text.quiet} ${styles.what}`}>{anomaly.what}</ForeignText>
        {anomaly.repeats && (
          <Pill tone="neutral" icon="history" class={styles.repeats}>
            {repeatsText(anomaly.repeats)}
          </Pill>
        )}
      </div>
    </div>
  );
};
