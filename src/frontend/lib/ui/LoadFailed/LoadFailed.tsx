// What a screen shows instead of its data when it could not load it: no automatic retries, one button.
// The badge shakes when a retry fails again, so the same screen still reads as an answer.
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Button } from "../Button/Button";
import { Empty } from "../Empty/Empty";
import styles from "./LoadFailed.module.css";

export interface LoadFailedProps {
  isRetrying: boolean;
  onRetry: () => void;
  title?: string;
  text?: string;
  retryLabel?: string;
}

// True for a moment each time a retry ends and the piece is still here: it failed again.
const useFailedAgain = (isRetrying: boolean): number => {
  const [failures, setFailures] = useState(0);
  const wasRetrying = useRef(isRetrying);
  useEffect(() => {
    if (wasRetrying.current && !isRetrying) setFailures((count) => count + 1);
    wasRetrying.current = isRetrying;
  }, [isRetrying]);
  return failures;
};

// While it retries, its arrows turn and the label stays.
const RetryButton = ({
  isRetrying,
  label,
  onRetry,
}: {
  isRetrying: boolean;
  label: string;
  onRetry: () => void;
}): JSX.Element => (
  <Button
    variant="primary"
    size="lg"
    icon="refresh-cw"
    class={isRetrying ? styles.isRetrying : undefined}
    onClick={onRetry}
  >
    {label}
  </Button>
);

export const LoadFailed = ({
  isRetrying,
  onRetry,
  title = "No se pudo cargar",
  text = "Revisá la conexión y probá de nuevo. Lo demás de la aplicación sigue andando.",
  retryLabel = "Reintentar",
}: LoadFailedProps): JSX.Element => {
  const failures = useFailedAgain(isRetrying);
  return (
    <div key={failures} class={`${styles.failed} ${failures ? styles.isAgain : ""}`}>
      <Empty icon="cloud-off" title={title} badgeMotion="pop">
        <p class={styles.text}>{text}</p>
        <RetryButton isRetrying={isRetrying} label={retryLabel} onRetry={onRetry} />
      </Empty>
    </div>
  );
};
