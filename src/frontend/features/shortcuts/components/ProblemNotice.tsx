// CU-24 RF-TE-26 (P-25): why the key did not stay; if other actions have it, the offer to change places, with the cursor
// on it.
import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { Button, Notice } from "@modules/ui-kit/client/ui/index";
import { isTaken, type KeyProblem } from "../keyProblem";
import { problemText } from "../problemText";
import { useShortcuts } from "../useShortcuts";
import styles from "./ActionRow.module.css";

const SwapButton = ({ isLeftWithout }: { isLeftWithout: boolean }): JSX.Element => (
  <Button variant="soft" size="sm" icon="refresh-cw" onClick={useShortcuts().swap}>
    {isLeftWithout ? "Usarla acá" : "Cambiarlas de lugar"}
  </Button>
);

export const ProblemNotice = ({ problem }: { problem: KeyProblem }): JSX.Element => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.querySelector("button")?.focus(), [problem]);
  return (
    <div ref={box} role="alert" class={styles.problem}>
      <Notice
        tone="urgent"
        icon="circle-alert"
        isInline
        action={isTaken(problem) && <SwapButton isLeftWithout={problem.isLeftWithout} />}
      >
        {problemText(problem)}
      </Notice>
    </div>
  );
};
