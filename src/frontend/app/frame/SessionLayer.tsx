// RF-US-10 RF-US-02 RF-US-09
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Empty, Gate, Icon, showToast, useViewport } from "@modules/ui-kit/client/ui/index";
import { getGoogleSignIn } from "@features/login/api";
import { QrCode } from "@features/login/components/QrCode";
import { useComputerCode } from "@features/login/components/useComputerCode";
import { fingerprintSignIn } from "@features/login/fingerprintSignIn";
import { environment } from "../environment";
import { session } from "../session";
import { frameAlerts } from "./frameAlerts";
import styles from "./SessionLayer.module.css";

const KEEP = "Lo que estabas haciendo queda como está.";

// S7 UI-6 RF-CF-21: where the person goes back in, when it is not the shop's real installation.
const places = {
  usual: "",
  preproduction: " Es la preproducción: una copia para probar.",
  unknown: " No se sabe si esta es la del negocio.",
} as const;
const placeText = (): string => places[environment.band.value ?? "usual"];

// The gate goes once the account is known, and the requests that were waiting go again (app/signInAgain.ts). Whoever
// came in may be someone else (another phone approved the code): the frame shows who, and what waited is dropped.
const signedIn = async (): Promise<void> => {
  await session.load();
  frameAlerts.isSessionExpired.value = false;
  showToast({ text: "Listo: entraste de nuevo", isOk: true, icon: "fingerprint" });
};

const clock = (left: number): string => `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

// The computer: the phone reads its code and its owner puts the fingerprint (RF-US-02), as in Ingreso.
const SessionQr = (): JSX.Element => {
  const qr = useComputerCode(() => void signedIn());
  return (
    <div class={styles.card}>
      <span class={styles.badge}>
        <Icon name="lock" size="l" />
      </span>
      <h2 class={styles.title}>Se cerró la sesión</h2>
      <p class={styles.sub}>
        Entrá de nuevo con tu celular para seguir. {KEEP}
        {placeText()}
      </p>
      <div class={styles.scan}>
        <div class={styles.qrBox}>
          <QrCode
            modules={qr.modules}
            isRenewing={qr.isRenewing}
            isRead={qr.isRead}
            onRead={qr.onSimulatedRead}
          />
        </div>
        <ol class={styles.steps}>
          <li>En el celular, abrí Ferrebress, tocá «Escanear código QR» y apuntá a este código.</li>
          <li>Poné la huella en el celular. Esta pantalla sigue sola.</li>
        </ol>
      </div>
      <p class={styles.renew}>
        El código cambia en <b>{clock(qr.left)}</b> y sirve una sola vez.
      </p>
    </div>
  );
};

// The phone: its fingerprint of the day (RF-US-09); with nothing to unlock (its 30 days passed), Google, which
// leaves the screen.
const SessionFingerprint = (): JSX.Element => {
  const [isBusy, setIsBusy] = useState(false);
  const enter = async (): Promise<void> => {
    setIsBusy(true);
    const outcome = await fingerprintSignIn();
    setIsBusy(false);
    if (outcome === "in") await signedIn();
    if (outcome === "google") await getGoogleSignIn("phone");
  };
  return (
    <div class={styles.sheet}>
      <Empty icon="fingerprint" iconSize="xl" title="Se cerró la sesión" badgeMotion="pulse" isEntering>
        <p class={styles.sub}>
          Poné la huella para seguir. {KEEP}
          {placeText()}
        </p>
      </Empty>
      <Button
        variant="primary"
        size="lg"
        isBlock
        icon="fingerprint"
        isBusy={isBusy}
        onClick={() => void enter()}
      >
        Entrar con la huella
      </Button>
    </div>
  );
};

// RF-US-10: the session expired in the middle of a task. The screen stays as it is, under a gate that
// asks to sign in again; once in, the gate goes and the task goes on.
export const SessionLayer = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  if (!frameAlerts.isSessionExpired.value) return null;
  return <Gate label="Se cerró la sesión">{isPhone ? <SessionFingerprint /> : <SessionQr />}</Gate>;
};
