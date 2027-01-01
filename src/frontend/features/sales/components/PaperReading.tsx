// CU-10 RF-VE-05 RF-GE-09, ADR-0034 §9
import type { JSX } from "preact";
import { Button, Icon, Meter } from "@modules/ui-kit/client/ui/index";
import type { Paper } from "../createPaper";
import { isUnread } from "@domain/ReceiptUpload/aiSpend";
import { stageText } from "../paperStage";
import styles from "./PaperReading.module.css";

export interface PaperReadingProps {
  paper: Paper;
  onStop: () => void;
}

// The page while it is read: how much of the photo went out, that the AI looks at it, and how many sales so far; and the way to
// stop waiting for it. A photo that is only kept is not read.
export const PaperReading = ({ paper, onStop }: PaperReadingProps): JSX.Element => {
  const stage = paper.stage.value;
  return (
    <span class={styles.reading}>
      <span class={styles.stage} aria-hidden="true">
        <Icon name="scan-text" size="s" class={stage.kind === "sending" ? "" : styles.looking} />
        <span class={styles.text}>{stageText(stage)}</span>
        {stage.kind === "sending" && <Meter class={styles.bar} value={stage.percent} />}
      </span>
      {!isUnread() && (
        <span class={styles.actions}>
          <Button variant="plain" size="sm" onClick={onStop}>
            Dejar de leer
          </Button>
        </span>
      )}
    </span>
  );
};
