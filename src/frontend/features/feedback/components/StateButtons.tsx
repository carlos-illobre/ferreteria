// CU-17 RF-EM-03
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Icon } from "@lib/ui/index";
import type { Report, ReportState } from "@shared/feedback/types";
import { useFeedback } from "../useFeedback";
import { StatePill } from "./StatePill";
import styles from "./FeedbackSide.module.css";

export interface StateButtonsProps {
  report: Report;
  // The phone's page: the buttons across, and it closes before the change.
  onDone?: () => void;
}

// Pending: «Marcar hecho» (a moment of spinner on the computer) or «Descartar»; closed: back to pending.
export const StateButtons = ({ report, onDone }: StateButtonsProps): JSX.Element => {
  const store = useFeedback();
  const [isBusy, setIsBusy] = useState(false);
  const size = onDone ? "md" : "sm";
  const go = (state: ReportState): void => {
    onDone?.();
    store.setState(report, state);
  };
  if (report.state !== "open")
    return (
      <>
        <StatePill report={report} class={styles.pill} />
        <Button variant="plain" size={size} isBlock={Boolean(onDone)} onClick={() => go("open")}>
          <Icon name="rotate-ccw" size="s" />
          Volver a pendiente
        </Button>
      </>
    );
  const done = (): void => {
    if (onDone) return go("done");
    setIsBusy(true);
    setTimeout(() => go("done"), 600);
  };
  return (
    <>
      <Button variant="primary" size="lg" isBlock isBusy={isBusy} onClick={done}>
        <Icon name="check" />
        <span>Marcar hecho</span>
      </Button>
      <Button variant="plain" size={size} isBlock={Boolean(onDone)} onClick={() => go("gone")}>
        Descartar
      </Button>
    </>
  );
};
