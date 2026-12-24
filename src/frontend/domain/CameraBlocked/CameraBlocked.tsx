// RF-GE-06 ADR-0035
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Icon, useViewport, type CameraProblem } from "@modules/ui-kit/client/ui/index";
import styles from "./CameraBlocked.module.css";

export interface CameraBlockedProps {
  // Why the camera does not open; Chrome blocking it by default.
  problem?: CameraProblem | undefined;
  // Asks Chrome for the camera again (ADR-0035 §5); the viewfinder replaces this once it is allowed.
  onRetry?: (() => void) | undefined;
}

// Chrome's own words: the site icon left of the address, then «Cámara» (on the phone, under «Permisos»).
const Steps = ({ isPhone }: { isPhone: boolean }): JSX.Element => (
  <ol class={styles.steps}>
    <li>
      <span>
        {"Tocá "}
        <span class={styles.site}>
          <Icon name="sliders-horizontal" size="s" />
        </span>
        {" a la izquierda de la dirección de la página."}
      </span>
    </li>
    <li>
      <span>{isPhone ? "Entrá a «Permisos» y activá «Cámara»." : "Activá «Cámara»."}</span>
    </li>
    <li>
      <span>Tocá «Reintentar».</span>
    </li>
  </ol>
);

// Without a camera or with another app holding it there are no Chrome steps: one plain sentence says what to do.
const OTHERS: Record<Exclude<CameraProblem, "blocked">, { title: string; lead: string }> = {
  missing: { title: "No encontramos una cámara", lead: "Conectá una cámara y tocá «Reintentar»." },
  busy: {
    title: "La cámara la está usando otra aplicación",
    lead: "Cerrá esa aplicación y tocá «Reintentar».",
  },
};

// What to do, by problem: Chrome's steps when it blocks the camera.
const ProblemHelp = ({ problem }: { problem: CameraProblem }): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  if (problem !== "blocked")
    return <span class={`${styles.lead} ${styles.isAlone}`}>{OTHERS[problem].lead}</span>;
  return (
    <>
      <span class={styles.lead}>Chrome no deja usar la cámara. Para habilitarla:</span>
      <Steps isPhone={isPhone} />
    </>
  );
};

// In the camera's window, in place of the viewfinder, when the camera does not open (RF-GE-06).
export const CameraBlocked = ({ problem = "blocked", onRetry }: CameraBlockedProps): JSX.Element => {
  const [tries, setTries] = useState(0);
  const retry = (): void => {
    setTries(tries + 1);
    onRetry?.();
  };
  return (
    <div class={styles.blocked} role="alert">
      {/* Each try shakes the camera again: it stays unusable until the problem is fixed. */}
      <span key={tries} class={`${styles.cam} ${tries ? styles.isAgain : ""}`}>
        <Icon name="camera" size="l" />
        <span class={styles.slash} />
      </span>
      <span class={styles.title}>
        {problem === "blocked" ? "La cámara está bloqueada" : OTHERS[problem].title}
      </span>
      <ProblemHelp problem={problem} />
      <Button onClick={retry}>Reintentar</Button>
    </div>
  );
};
