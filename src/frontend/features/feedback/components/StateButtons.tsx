// CU-17 RF-EM-03
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, DecisionButtons } from "@modules/ui-kit/client/ui/index";
import type { Report, ReportState } from "@shared/feedback/types";
import { useFeedback } from "../useFeedback";
import { StatePill } from "./StatePill";
import styles from "./FeedbackSide.module.css";

export interface StateButtonsProps {
  report: Report;
  // The phone's page: the buttons across, and it closes before the change.
  onDone?: () => void;
}

const shortcuts = { mainShortcut: "feedback.done", otherShortcut: "feedback.discard" };

// Pending: «Marcar hecho» (its spinner while it is saved, on the computer) or «Descartar»; closed: back
// to pending.
export const StateButtons = ({ report, onDone }: StateButtonsProps): JSX.Element => {
  const store = useFeedback();
  const [isBusy, setIsBusy] = useState(false);
  const go = (state: ReportState): void => {
    onDone?.();
    store.setState(report, state);
  };
  if (report.state !== "open")
    return (
      <>
        <StatePill report={report} class={styles.pill} />
        <Button
          variant="plain"
          size={onDone ? "md" : "sm"}
          isBlock={Boolean(onDone)}
          icon="rotate-ccw"
          onClick={() => go("open")}
        >
          Volver a pendiente
        </Button>
      </>
    );
  // The phone's page closes at once, so only the computer shows the wait.
  const done = (): void => {
    if (onDone) onDone();
    else setIsBusy(true);
    void store.markDone(report).then(() => setIsBusy(false));
  };
  return (
    <DecisionButtons
      mainLabel="Marcar hecho"
      otherLabel="Descartar"
      mainIcon="check"
      isWide={Boolean(onDone)}
      isBusy={isBusy}
      {...shortcuts}
      onMain={done}
      onOther={() => go("gone")}
    />
  );
};
