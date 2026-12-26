// CU-01
// The phone's entry (lineamientos «Ingreso en el celular» [SI]): logo, «Iniciá sesión», Google, the
// fingerprint (the strong action) and the computer's code; «Conocer más» below.
import type { CSSProperties, JSX } from "preact";
import { useRef } from "preact/hooks";
import { Icon, ThemeToggle } from "@modules/ui-kit/client/ui/index";
import logoDark from "@domain/Brand/logo-oscuro.svg";
import { ComputerScanSheet } from "./ComputerScanSheet";
import { FingerprintSheet } from "./FingerprintSheet";
import { GoogleButton } from "./GoogleButton";
import { PhoneMore } from "./PhoneMore";
import { RoundButton } from "./RoundButton";
import { usePhoneSignIn, type PhoneSignIn } from "./usePhoneSignIn";
import styles from "./LoginPhone.module.css";

// The pieces come in one after the other.
const delay = (ms: number): CSSProperties => ({ "--d": `${ms}ms` });

// Google, the fingerprint (the strong action) and the computer's code.
const PhoneWays = ({ way }: { way: PhoneSignIn }): JSX.Element => (
  <>
    <div style={delay(150)} class={`${styles.google} ${styles.rise}`}>
      <GoogleButton look="white" isBusy={way.busy === "google"} onClick={() => way.signIn("google")} />
    </div>
    <div style={delay(180)} class={`${styles.or} ${styles.rise}`}>
      o
    </div>
    <RoundButton
      class={styles.rise}
      style={delay(210)}
      look="finger"
      icon="fingerprint"
      label="Ingresar con huella"
      description="Sin contraseña"
      isBusy={way.busy === "finger"}
      onClick={() => way.signIn("finger")}
    />
    <div style={delay(240)} class={`${styles.or} ${styles.rise}`}>
      o
    </div>
    <RoundButton
      class={styles.rise}
      style={delay(270)}
      look="code"
      icon="qr-code"
      label="Escanear código QR"
      description="Entrá en la compu con su código"
      onClick={way.scan}
    />
  </>
);

export const LoginPhone = (): JSX.Element => {
  const way = usePhoneSignIn();
  const scene = useRef<HTMLElement>(null);
  const more = useRef<HTMLDivElement>(null);
  return (
    <main ref={scene} class={styles.scene}>
      <div class={styles.photo} aria-hidden="true" />
      <ThemeToggle look="glass" label="Cambiar el modo" class={styles.mode} />
      <div class={styles.in}>
        <img class={`${styles.logo} ${styles.rise}`} src={logoDark} alt="Ferrebress" />
        <div style={delay(40)} class={`${styles.eyebrow} ${styles.rise}`}>
          El sistema del mostrador
        </div>
        <h1 style={delay(80)} class={`${styles.title} ${styles.rise}`}>
          Iniciá sesión
        </h1>
        <p style={delay(110)} class={`${styles.sub} ${styles.rise}`}>
          Precios, ventas y stock <em>de la ferretería.</em>
        </p>
        <PhoneWays way={way} />
        <button
          type="button"
          style={delay(320)}
          class={`${styles.know} ${styles.rise}`}
          onClick={() => more.current?.scrollIntoView({ block: "start" })}
        >
          Conocer más
          <Icon name="chevron-down" size="s" />
        </button>
      </div>
      <div ref={more}>
        <PhoneMore onBack={() => scene.current?.scrollTo({ top: 0 })} />
      </div>
      {way.sheet === "fingerprint" && <FingerprintSheet onDone={way.enter} onClose={way.closeSheet} />}
      {way.sheet === "scan" && (
        <ComputerScanSheet key={way.code} code={way.code} onClose={way.closeSheet} onIn={way.enter} />
      )}
    </main>
  );
};
