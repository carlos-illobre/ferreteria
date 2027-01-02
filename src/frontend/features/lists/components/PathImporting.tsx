// CU-04 RF-LP-20 RF-LP-21: nothing is left to ask: in a few seconds the list is imported by itself, and no price changed yet; whoever gave the last answer may
// take it back. How it ended comes from the server (listSheetChanged), and is asked for too, in case it does not come.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Card, CardBody, ForeignText, Meter } from "@modules/ui-kit/client/ui/index";
import type { SheetStep } from "@shared/lists/sheetPathTypes";
import { importingText } from "../pathTexts";
import { usePath } from "../usePath";
import styles from "./Path.module.css";

const askAgainMs = 3_000;

// The seconds left, from the ones the server said.
const useSecondsLeft = (seconds: number): number => {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    setLeft(seconds);
    const end = Date.now() + seconds * 1000;
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 250);
    return () => clearInterval(timer);
  }, [seconds]);
  return left;
};

const useEnding = (isOver: boolean): void => {
  const { refresh } = usePath();
  useEffect(() => {
    if (!isOver) return undefined;
    const timer = setInterval(() => void refresh(), askAgainMs);
    return () => clearInterval(timer);
  }, [isOver]);
};

const LastAnswer = (): JSX.Element => {
  const { path, sending, undo } = usePath();
  const last = path.value.undo;
  if (!last) return <p class={text.body}>Quien dio la última respuesta todavía puede deshacerla.</p>;
  return (
    <>
      <div class={styles.product}>
        <span class={text.quiet}>Lo último que contestaste</span>
        <span class={text.row}>
          <ForeignText>{last.text}</ForeignText>
        </span>
      </div>
      <div class={styles.outs}>
        <Button variant="primary" size="lg" icon="undo-2" isBusy={sending.value === "undo"} onClick={undo}>
          Deshacer
        </Button>
      </div>
    </>
  );
};

const Counting = ({ step }: { step: Extract<SheetStep, { kind: "importing" }> }): JSX.Element => {
  // The server's seconds may come again, fewer: the bar goes from the ones it started with.
  const [most] = useState(Math.max(step.seconds, 1));
  const left = useSecondsLeft(step.seconds);
  useEnding(left === 0);
  return (
    <Card class={styles.narrow}>
      <CardBody gap="s4">
        <h2 class={styles.ask}>
          <span role="timer">{importingText(left)}</span>
        </h2>
        <Meter value={(left / most) * 100} tone="brand" label="Lo que falta" />
        <p class={text.body}>
          <b>Todavía no cambió ningún precio.</b>
          {left > 0 && " No hace falta que te quedes: se importa sola."}
        </p>
        {left > 0 && <LastAnswer />}
      </CardBody>
    </Card>
  );
};

export const PathImporting = (): JSX.Element | null => {
  const { step } = usePath().path.value;
  return step.kind === "importing" ? <Counting step={step} /> : null;
};
