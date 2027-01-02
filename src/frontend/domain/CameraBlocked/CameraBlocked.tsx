// RF-GE-06 RF-VE-21 ADR-0035: why the camera, or the microphone, does not open, and what to do.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Icon, useViewport, type CameraProblem } from "@modules/ui-kit/client/ui/index";
import styles from "./CameraBlocked.module.css";

export interface CameraBlockedProps {
  // The camera by default.
  device?: "camera" | "mic";
  // Why it does not open; Chrome blocking it by default.
  problem?: CameraProblem | undefined;
  // Asks Chrome again (ADR-0035 §5); the viewfinder, or what listens, replaces this once it is allowed.
  onRetry?: (() => void) | undefined;
}

type Device = NonNullable<CameraBlockedProps["device"]>;

interface Texts {
  // As Chrome calls it.
  name: string;
  lead: string;
  // Without one, or with another app holding it, there are no Chrome steps: one plain sentence says what to do.
  others: Record<Exclude<CameraProblem, "blocked">, string>;
  titles: Record<CameraProblem, string>;
}

const TEXTS: Record<Device, Texts> = {
  camera: {
    name: "Cámara",
    lead: "Chrome no deja usar la cámara. Para habilitarla:",
    others: {
      missing: "Conectá una cámara y tocá «Reintentar».",
      busy: "Cerrá esa aplicación y tocá «Reintentar».",
    },
    titles: {
      blocked: "La cámara está bloqueada",
      missing: "No encontramos una cámara",
      busy: "La cámara la está usando otra aplicación",
    },
  },
  mic: {
    name: "Micrófono",
    lead: "Chrome no deja usar el micrófono. Para habilitarlo:",
    others: {
      missing: "Conectá un micrófono y tocá «Reintentar».",
      busy: "Cerrá esa aplicación y tocá «Reintentar».",
    },
    titles: {
      blocked: "El micrófono está bloqueado",
      missing: "No encontramos un micrófono",
      busy: "El micrófono lo está usando otra aplicación",
    },
  },
};

// Chrome's own words: the site icon left of the address, then «Cámara» (on the phone, under «Permisos»).
const Steps = ({ name }: { name: string }): JSX.Element => (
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
      <span>
        {useViewport().isPhone.value ? `Entrá a «Permisos» y activá «${name}».` : `Activá «${name}».`}
      </span>
    </li>
    <li>
      <span>Tocá «Reintentar».</span>
    </li>
  </ol>
);

// What to do, by problem: Chrome's steps when it blocks it.
const ProblemHelp = ({ problem, texts }: { problem: CameraProblem; texts: Texts }): JSX.Element => {
  if (problem !== "blocked")
    return <span class={`${styles.lead} ${styles.isAlone}`}>{texts.others[problem]}</span>;
  return (
    <>
      <span class={styles.lead}>{texts.lead}</span>
      <Steps name={texts.name} />
    </>
  );
};

// In the camera's window, in place of the viewfinder, when the camera does not open (RF-GE-06); or in the microphone's.
export const CameraBlocked = (props: CameraBlockedProps): JSX.Element => {
  const { device = "camera", problem = "blocked", onRetry } = props;
  const [tries, setTries] = useState(0);
  const retry = (): void => {
    setTries(tries + 1);
    onRetry?.();
  };
  return (
    <div class={styles.blocked} role="alert">
      {/* Each try shakes the icon again: it stays unusable until the problem is fixed. */}
      <span key={tries} class={`${styles.cam} ${tries ? styles.isAgain : ""}`}>
        <Icon name={device} size="l" />
        <span class={styles.slash} />
      </span>
      <span class={styles.title}>{TEXTS[device].titles[problem]}</span>
      <ProblemHelp problem={problem} texts={TEXTS[device]} />
      <Button onClick={retry}>Reintentar</Button>
    </div>
  );
};
