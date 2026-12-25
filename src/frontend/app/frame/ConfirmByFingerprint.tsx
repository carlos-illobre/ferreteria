// RF-US-29 RF-US-33: on the phone, who acts confirms with its fingerprint again; with none registered on it, registering
// it comes first, and that needs a Google sign-in of the last minutes.
import type { ComponentChildren, JSX } from "preact";
import { Button, Empty } from "@modules/ui-kit/client/ui/index";
import { googleTrip } from "@features/login/googleTrip";
import { useFingerprintConfirm, type FingerprintStep } from "./useFingerprintConfirm";
import styles from "./ConfirmLayer.module.css";

const says: Record<FingerprintStep, { title: string; text: ComponentChildren; button: string }> = {
  confirm: {
    title: "Confirmá que sos vos",
    text: "Para este cambio confirmá que sos vos. Poné la huella: con una sesión robada no alcanza.",
    button: "Confirmar con la huella",
  },
  register: {
    title: "Primero registrá tu huella",
    text: "Para este cambio hace falta tu huella, y en este celular todavía no está registrada.",
    button: "Registrar la huella",
  },
  google: {
    title: "Entrá de nuevo con Google",
    text: "Para registrar tu huella, entrá otra vez con Google en este celular. Volvés a esta pantalla para hacer el cambio.",
    button: "Entrar con Google",
  },
};

export const ConfirmByFingerprint = ({ onCancel }: { onCancel: () => void }): JSX.Element => {
  const fingerprint = useFingerprintConfirm();
  const { title, text, button } = says[fingerprint.step];
  const toGoogle = (): void => googleTrip.start({ path: location.pathname });
  const isGoogle = fingerprint.step === "google";
  return (
    <div class={styles.sheet}>
      <Empty
        key={fingerprint.step}
        icon="fingerprint"
        iconSize="xl"
        title={title}
        badgeMotion="pulse"
        isEntering
      >
        <p class={styles.sub}>{text}</p>
      </Empty>
      <Button
        variant="primary"
        size="lg"
        isBlock
        icon={isGoogle ? "log-in" : "fingerprint"}
        isBusy={fingerprint.isBusy}
        onClick={isGoogle ? toGoogle : fingerprint.go}
      >
        {button}
      </Button>
      <Button variant="plain" size="lg" isBlock onClick={onCancel}>
        Cancelar
      </Button>
    </div>
  );
};
