// CU-03 RF-AN-02 RF-LP-02
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, DecisionButtons, Pill } from "@lib/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import { useAnomalies } from "../useAnomalies";
import styles from "./AnomalySide.module.css";

export interface ResolveButtonsProps {
  anomaly: Anomaly;
  comment: string;
  // The phone's page: both buttons across, and it closes before resolving.
  onDone?: () => void;
}

// Without a way to resolve it in one tap, it is only marked reviewed: that one waits for the comment.
const MARK_REVIEWED = "Marcar revisada";

export const needsComment = (anomaly: Anomaly): boolean => anomaly.fix === MARK_REVIEWED;

const parserWaitingOn = ({ detail }: Anomaly): string | null =>
  detail?.type === "parser" && detail.request?.state === "waiting" ? detail.request.on : null;

// RF-LP-02: the parser was asked for; only discarding the file is left until it arrives.
const Asked = (props: { on: string; isWide: boolean; onOther: () => void }): JSX.Element => (
  <>
    <Pill tone="urgent" icon="hourglass" size="lg" class={`${styles.done} ${styles.asked}`}>
      Lector pedido el {props.on}
    </Pill>
    <Button variant="plain" size={props.isWide ? "md" : "sm"} isBlock={props.isWide} onClick={props.onOther}>
      Descartar la planilla
    </Button>
  </>
);

// The suggested way and the other, each resolving in one tap (RF-AN-02); the suggested one shows its
// spinner while the backend applies it.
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
    void store.fix(anomaly, comment.trim()).then(() => setIsBusy(false));
  };
  const resolveOther = (): void => {
    onDone?.();
    store.resolve(anomaly, anomaly.alt, comment.trim());
  };
  const askedOn = parserWaitingOn(anomaly);
  if (askedOn) return <Asked on={askedOn} isWide={Boolean(onDone)} onOther={resolveOther} />;
  return (
    <DecisionButtons
      mainLabel={anomaly.fix}
      otherLabel={anomaly.alt}
      mainIcon={onDone ? undefined : "check"}
      isWide={Boolean(onDone)}
      isBusy={isBusy}
      isDisabled={needsComment(anomaly) && !comment.trim()}
      onMain={fix}
      onOther={resolveOther}
    />
  );
};
