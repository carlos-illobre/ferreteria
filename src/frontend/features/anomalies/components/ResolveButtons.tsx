// CU-03 RF-AN-02
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { DecisionButtons, Pill } from "@lib/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import { useAnomalies } from "../useAnomalies";
import styles from "./AnomalySide.module.css";

export interface ResolveButtonsProps {
  anomaly: Anomaly;
  comment: string;
  // The phone's page: both buttons across, and it closes before resolving.
  onDone?: () => void;
}

// The suggested way and the other; both wait for the comment (RF-AN-02). The suggested one shows its
// spinner while the backend applies it (anomalies.html Mock.busy).
export const ResolveButtons = ({ anomaly, comment, onDone }: ResolveButtonsProps): JSX.Element => {
  const store = useAnomalies();
  const [isBusy, setIsBusy] = useState(false);
  if (anomaly.review)
    return (
      <Pill tone="success" icon="circle-check" class={styles.done}>
        {anomaly.review.label}
      </Pill>
    );
  // The phone's page closes at once, so only the computer shows the wait.
  const fix = (): void => {
    if (onDone) onDone();
    else setIsBusy(true);
    void store.fix(anomaly, comment.trim());
  };
  const resolveOther = (): void => {
    onDone?.();
    store.resolve(anomaly, anomaly.alt, comment.trim());
  };
  return (
    <DecisionButtons
      mainLabel={anomaly.fix}
      otherLabel={anomaly.alt}
      mainIcon={onDone ? undefined : "check"}
      isWide={Boolean(onDone)}
      isBusy={isBusy}
      isDisabled={!comment.trim()}
      onMain={fix}
      onOther={resolveOther}
    />
  );
};
