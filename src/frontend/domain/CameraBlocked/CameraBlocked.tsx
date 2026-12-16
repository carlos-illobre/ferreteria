// RF-GE-06 ADR-0035
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Icon, useViewport } from "@lib/ui/index";
import styles from "./CameraBlocked.module.css";

export interface CameraBlockedProps {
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

// In the camera's window, in place of the viewfinder, when Chrome has the camera blocked.
export const CameraBlocked = ({ onRetry }: CameraBlockedProps): JSX.Element => {
  const [tries, setTries] = useState(0);
  const retry = (): void => {
    setTries(tries + 1);
    onRetry?.();
  };
  return (
    <div class={styles.blocked} role="alert">
      {/* Each try shakes the camera again: it is still blocked until Chrome allows it. */}
      <span key={tries} class={`${styles.cam} ${tries ? styles.isAgain : ""}`}>
        <Icon name="camera" size="l" />
        <span class={styles.slash} />
      </span>
      <span class={styles.title}>La cámara está bloqueada</span>
      <span class={styles.lead}>Chrome no deja usar la cámara. Para habilitarla:</span>
      <Steps isPhone={useViewport().isPhone.value} />
      <Button onClick={retry}>Reintentar</Button>
    </div>
  );
};
