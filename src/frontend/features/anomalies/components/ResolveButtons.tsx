// CU-03 RF-AN-02
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Icon, Pill } from "@lib/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import { useAnomalies } from "../useAnomalies";
import styles from "./AnomalySide.module.css";

export interface ResolveButtonsProps {
  anomaly: Anomaly;
  comment: string;
  // The phone's page: both buttons across, and it closes before resolving.
  onDone?: () => void;
}

// The suggested way and the other; both wait for the comment (RF-AN-02). On the computer the suggested
// one shows its spinner a moment (anomalies.html Mock.busy).
export const ResolveButtons = ({ anomaly, comment, onDone }: ResolveButtonsProps): JSX.Element => {
  const store = useAnomalies();
  const [isBusy, setIsBusy] = useState(false);
  if (anomaly.review)
    return (
      <Pill tone="success" icon="circle-check" class={styles.done}>
        {anomaly.review.label}
      </Pill>
    );
  const canResolve = Boolean(comment.trim());
  const resolve = (how: string): void => {
    onDone?.();
    store.resolve(anomaly, how, comment.trim());
  };
  const fix = (): void => {
    if (onDone) return resolve(anomaly.fix);
    setIsBusy(true);
    setTimeout(() => resolve(anomaly.fix), 700);
  };
  return (
    <>
      <Button variant="primary" size="lg" isBlock isBusy={isBusy} isDisabled={!canResolve} onClick={fix}>
        {!onDone && <Icon name="check" />}
        <span>{anomaly.fix}</span>
      </Button>
      <Button
        variant="plain"
        size={onDone ? "md" : "sm"}
        isBlock={Boolean(onDone)}
        isDisabled={!canResolve}
        onClick={() => resolve(anomaly.alt)}
      >
        {anomaly.alt}
      </Button>
    </>
  );
};
