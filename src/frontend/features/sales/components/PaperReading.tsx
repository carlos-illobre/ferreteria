// CU-10 RF-VE-05 RF-GE-09, ADR-0034 §9
import type { JSX } from "preact";
import { Icon, Meter } from "@modules/ui-kit/client/ui/index";
import type { Paper } from "../createPaper";
import { stageText } from "../paperStage";
import styles from "./PaperReading.module.css";

// The page while it is read: how much of the photo went out, that the AI looks at it, and how many sales so far.
export const PaperReading = ({ paper }: { paper: Paper }): JSX.Element => {
  const stage = paper.stage.value;
  return (
    <span class={styles.reading} aria-hidden="true">
      <Icon name="scan-text" size="s" class={stage.kind === "sending" ? "" : styles.looking} />
      <span class={styles.text}>{stageText(stage)}</span>
      {stage.kind === "sending" && <Meter class={styles.bar} value={stage.percent} />}
    </span>
  );
};
