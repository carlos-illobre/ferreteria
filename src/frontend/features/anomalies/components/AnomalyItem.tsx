// CU-03 RF-AN-01
import type { JSX } from "preact";
import { ListItem, Pill, Tile } from "@lib/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import { anomalyKinds } from "../anomalyKinds";
import text from "./anomalyText.module.css";
import styles from "./AnomalyList.module.css";

export interface AnomalyItemProps {
  anomaly: Anomaly;
  isOpen: boolean;
  onOpen: () => void;
}

// One anomaly: its kind, what happened and when; a reviewed one is struck through.
export const AnomalyItem = ({ anomaly, isOpen, onOpen }: AnomalyItemProps): JSX.Element => {
  const look = anomalyKinds[anomaly.kind];
  const end = (
    <>
      {anomaly.review ? (
        <Pill tone="success" icon="circle-check">
          Revisada
        </Pill>
      ) : (
        <Pill tone={look.pill}>{look.label}</Pill>
      )}
      <span class={text.quieter}>{anomaly.when}</span>
    </>
  );
  return (
    <ListItem
      lead={<Tile icon={look.icon} tone={look.tile} />}
      end={end}
      isOpen={isOpen}
      class={`${styles.item} ${anomaly.review ? styles.isDone : ""}`}
      onClick={onOpen}
    >
      <span class={`${text.row} ${styles.title}`}>{anomaly.title}</span>
      <span class={text.quiet}>{anomaly.what}</span>
    </ListItem>
  );
};
