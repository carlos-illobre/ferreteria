// The inside of a failure toast: the red badge, what was not saved, «Reintentar» (not where nobody
// is in) and, if it may, «✕».
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button } from "../Button/Button";
import { Icon } from "../Icon/Icon";
import type { ToastFailure } from "./toastList";
import { toastSettings } from "./toastSettings";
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

// «Reintentar» and, if it may be closed, «✕». Where nobody is in, only «✕».
const Buttons = ({
  props,
  isRetrying,
  retry,
}: {
  props: FailureBodyProps;
  isRetrying: boolean;
  retry: () => void;
}): JSX.Element => {
  const canRetry = toastSettings.canRetry();
  return (
    <>
      {canRetry && (
        <Button
          size="sm"
          class={`${styles.undo} ${isRetrying ? styles.isRetrying : ""}`}
          icon="refresh-cw"
          onClick={retry}
        >
          {props.retryLabel}
        </Button>
      )}
      {(props.failure.isClosable || !canRetry) && (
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

// S11 NEW-20: one that may have been saved does not say it was not.
const textOf = ({ text, failure }: FailureBodyProps): string =>
  failure.isUnsure?.() ? toastSettings.unsureText({ text, kind: failure.kind }) : text;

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
      <span class={styles.text}>{textOf(props)}</span>
      <Buttons props={props} isRetrying={step === "retrying"} retry={retry} />
    </>
  );
};
