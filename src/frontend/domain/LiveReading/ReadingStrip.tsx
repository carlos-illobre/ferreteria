// CU-10 CU-13 CU-15 CU-18 RF-GE-09, ADR-0034 §9
import type { ComponentChildren, JSX } from "preact";
import { useRef } from "preact/hooks";
import { Button, Icon } from "@modules/ui-kit/client/ui/index";
import type { LiveStage, LiveWords } from "./liveStage";
import { ReadingNow } from "./ReadingNow";
import styles from "./ReadingStrip.module.css";

interface CutProps {
  // «Se cortó: pueden faltar ventas».
  cutText: string;
  onRetry: () => void;
  // «Dejar lo leído»; none: nothing was.
  onKeep?: (() => void) | null;
}

export interface ReadingStripProps extends CutProps {
  state: "reading" | "cut" | "read";
  stage: LiveStage;
  words: LiveWords;
  // What a screen reader hears of the reading: other words than the ones in sight, not to be found twice.
  said: string;
  onStop: () => void;
  // Once read.
  children?: ComponentChildren;
}

// RF-GE-09: what is in sight may not be all.
const Cut = ({ cutText, onRetry, onKeep }: CutProps): JSX.Element => (
  <span class={styles.reading}>
    <span class={styles.stage}>
      <Icon name="circle-alert" size="s" class={styles.alert} />
      <span class={styles.text}>{cutText}</span>
    </span>
    <span class={styles.actions}>
      {onKeep && (
        <Button variant="plain" size="sm" onClick={onKeep}>
          Dejar lo leído
        </Button>
      )}
      <Button variant="soft" size="sm" onClick={onRetry}>
        Reintentar
      </Button>
    </span>
  </span>
);

// How the reading of a paper goes, in one row of always the same height: what is under it never moves.
export const ReadingStrip = (props: ReadingStripProps): JSX.Element => {
  const { state, stage, words, said, cutText, children } = props;
  const strip = useRef<HTMLDivElement>(null);
  // Its button goes away: the cursor stays in the row, not lost out of the window.
  const answer = (act: () => void) => () => {
    strip.current?.focus();
    act();
  };
  const row = (): ComponentChildren => {
    if (state === "reading") return <ReadingNow stage={stage} words={words} onStop={answer(props.onStop)} />;
    if (state === "read") return children;
    const onKeep = props.onKeep ? answer(props.onKeep) : null;
    return <Cut cutText={cutText} onRetry={answer(props.onRetry)} onKeep={onKeep} />;
  };
  return (
    <div ref={strip} class={styles.strip} tabIndex={-1}>
      <span class={styles.said} role="status">
        {said}
      </span>
      {row()}
    </div>
  );
};
