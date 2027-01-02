// CU-17 RF-EM-03 RF-EM-07
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import { Button, ConfirmDialog, DecisionButtons } from "@modules/ui-kit/client/ui/index";
import type { Report } from "@shared/feedback/types";
import { useFeedback } from "../useFeedback";
import { StatePill } from "./StatePill";
import styles from "./FeedbackSide.module.css";

interface StateButtonsProps {
  report: Report;
  // The phone's page: the buttons across, and it closes before the change.
  onDone?: (() => void) | undefined;
}

const shortcuts = { mainShortcut: "feedback.done", otherShortcut: "feedback.discard" };

// RF-EM-03: «Descartar» is right under the main button, so it asks first.
const DiscardAsk = (props: { onClose: () => void; onConfirm: () => void }): JSX.Element => (
  <ConfirmDialog title="¿Descartar el reporte?" icon="x" confirmLabel="Descartar" {...props}>
    Pasa a «Descartados». Desde ahí lo podés volver a pendiente.
  </ConfirmDialog>
);

// Pending: «Marcar hecho» (its spinner while it is saved, on the computer) or «Descartar».
const Decide = ({ report, onDone }: StateButtonsProps): JSX.Element => {
  const store = useFeedback();
  const [isBusy, setIsBusy] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  // The phone's page closes at once, so only the computer shows the wait.
  const done = (): void => {
    if (onDone) onDone();
    else setIsBusy(true);
    void store.markDone(report).then(() => setIsBusy(false));
  };
  const discard = (): void => {
    setIsAsking(false);
    onDone?.();
    store.setState(report, "gone");
  };
  return (
    <>
      <DecisionButtons
        mainLabel="Marcar hecho"
        otherLabel="Descartar"
        mainIcon="check"
        isWide={Boolean(onDone)}
        isBusy={isBusy}
        {...shortcuts}
        onMain={done}
        onOther={() => setIsAsking(true)}
      />
      {isAsking && <DiscardAsk onClose={() => setIsAsking(false)} onConfirm={discard} />}
    </>
  );
};

// Closed: back to pending.
const StateChange = ({ report, onDone }: StateButtonsProps): JSX.Element => {
  const store = useFeedback();
  if (report.state === "open") return <Decide key={report.id} report={report} onDone={onDone} />;
  const reopen = (): void => {
    onDone?.();
    store.setState(report, "open");
  };
  return (
    <>
      <StatePill report={report} class={styles.pill} />
      <Button
        variant="plain"
        size={onDone ? "md" : "sm"}
        isBlock={Boolean(onDone)}
        icon="rotate-ccw"
        onClick={reopen}
      >
        Volver a pendiente
      </Button>
    </>
  );
};

// What goes under a report: its state to change, for who reviews them; for who sent it, how it ended, if it did (null: nothing).
export const stateFoot = (report: Report, onDone?: () => void): JSX.Element | null => {
  if (canDo("feedback.manage")) return <StateChange report={report} onDone={onDone} />;
  return report.state === "open" ? null : <StatePill report={report} class={styles.pill} />;
};
