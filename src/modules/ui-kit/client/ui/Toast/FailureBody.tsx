// The inside of a failure toast: the red badge, what was not saved, «Reintentar» and, if it may, «✕».
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button } from "../Button/Button";
import { Icon } from "../Icon/Icon";
import type { ToastFailure } from "./toastList";
import styles from "./Toast.module.css";

export interface FailureBodyProps {
  text: string;
  failure: ToastFailure;
  retryLabel: string;
  closeLabel: string;
  onDone: () => void;
}

type Step = "failed" | "retrying" | "saved";

// After «Reintentar»: saved (check, then away) or failed again (the badge shakes once more).
const useRetry = ({
  failure,
  onDone,
}: FailureBodyProps): { step: Step; tries: number; retry: () => void } => {
  const [step, setStep] = useState<Step>("failed");
  const [tries, setTries] = useState(0);
  const retry = async (): Promise<void> => {
    setStep("retrying");
    const isSaved = await failure.onRetry();
    setTries((count) => count + 1);
    setStep(isSaved ? "saved" : "failed");
    if (isSaved) setTimeout(onDone, 2200);
  };
  return { step, tries, retry: () => void retry() };
};

export const FailureBody = (props: FailureBodyProps): JSX.Element => {
  const { step, tries, retry } = useRetry(props);
  if (step === "saved")
    return (
      <>
        <span class={styles.ok}>
          <Icon name="check" size="s" />
        </span>
        <span class={`${styles.text} ${styles.swap}`}>{props.failure.retriedText}</span>
      </>
    );
  return (
    <>
      <span key={tries} class={styles.failBadge}>
        <Icon name="cloud-off" size="s" />
      </span>
      <span class={styles.text}>{props.text}</span>
      <Button
        size="sm"
        class={`${styles.undo} ${step === "retrying" ? styles.isRetrying : ""}`}
        icon="refresh-cw"
        onClick={retry}
      >
        {props.retryLabel}
      </Button>
      {props.failure.isClosable && (
        <Button
          size="sm"
          isIcon
          class={styles.undo}
          icon="x"
          label={props.closeLabel}
          onClick={props.onDone}
        />
      )}
    </>
  );
};
