// RF-GE-09, ADR-0034 §9
import type { JSX } from "preact";
import { Button, Icon, Meter } from "@modules/ui-kit/client/ui/index";
import { isUnread } from "@domain/ReceiptUpload/aiSpend";
import { type LiveStage, liveText, type LiveWords } from "./liveStage";
import styles from "./ReadingStrip.module.css";

export interface ReadingNowProps {
  stage: LiveStage;
  words: LiveWords;
  onStop: () => void;
}

// A photo while it is read: how much of it went out, that the AI looks at it, and how many lines so far; and the way to
// stop waiting for it. A photo that is only kept is not read.
export const ReadingNow = ({ stage, words, onStop }: ReadingNowProps): JSX.Element => (
  <span class={styles.reading}>
    <span class={styles.stage} aria-hidden="true">
      <Icon name="scan-text" size="s" class={stage.kind === "sending" ? "" : styles.looking} />
      <span class={styles.text}>{liveText(stage, words)}</span>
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
