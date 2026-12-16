// RF-US-10
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Empty, Gate, Icon, showToast, useViewport } from "@lib/ui/index";
import { mockDelay } from "@lib/dev/mockDelay";
import { getPhoneScan } from "@features/login/api";
import { QrCode } from "@features/login/components/QrCode";
import { useQrCountdown } from "@features/login/components/useQrCountdown";
import { frameAlerts } from "./frameAlerts";
import styles from "./SessionLayer.module.css";

const KEEP = "Lo que estabas haciendo queda como está.";

const signedIn = (): void => {
  frameAlerts.isSessionExpired.value = false;
  showToast({ text: "Listo: entraste de nuevo", isOk: true, icon: "fingerprint" });
};

const clock = (left: number): string => `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

// The computer: the phone reads its code and its owner puts the fingerprint (RF-US-02), as in Ingreso.
const SessionQr = (): JSX.Element => {
  const [isRead, setIsRead] = useState(false);
  const qr = useQrCountdown(isRead);
  const read = async (): Promise<void> => {
    if (isRead) return;
    setIsRead(true);
    if ((await getPhoneScan()) === "in") signedIn();
    else setIsRead(false);
  };
  return (
    <div class={styles.card}>
      <span class={styles.badge}>
        <Icon name="lock" size="l" />
      </span>
      <h2 class={styles.title}>Se cerró la sesión</h2>
      <p class={styles.sub}>Entrá de nuevo con tu celular para seguir. {KEEP}</p>
      <div class={styles.scan}>
        <div class={styles.qrBox}>
          <QrCode
            modules={qr.modules}
            isRenewing={qr.isRenewing}
            isRead={isRead}
            onRead={() => void read()}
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

// The phone: its own fingerprint (CU-01).
const SessionFingerprint = (): JSX.Element => {
  const [isBusy, setIsBusy] = useState(false);
  const enter = async (): Promise<void> => {
    setIsBusy(true);
    // Mock until the session is connected (app/session.ts).
    await mockDelay(1100);
    signedIn();
  };
  return (
    <div class={styles.sheet}>
      <Empty icon="fingerprint" iconSize="xl" title="Se cerró la sesión" badgeMotion="pulse" isEntering>
        <p class={styles.sub}>Poné la huella para seguir. {KEEP}</p>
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
