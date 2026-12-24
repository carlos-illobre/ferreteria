// RF-US-29 RF-US-02
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Empty, Gate, Notice, showToast, useViewport } from "@modules/ui-kit/client/ui/index";
import { saveConfirmCancelled } from "@features/login/api";
import { GoogleButton } from "@features/login/components/GoogleButton";
import { answerConfirm, isOnlyPreparing } from "../confirmAgain";
import { repeatPendingAction } from "../confirmReturn";
import { session } from "../session";
import { frameAlerts } from "./frameAlerts";
import { confirmWithGoogle } from "./confirmWithGoogle";
import { googleConfirmText } from "./googleConfirmText";
import { useFingerprintConfirm } from "./useFingerprintConfirm";
import styles from "./ConfirmLayer.module.css";

const ASK = "Para este cambio confirmá que sos vos.";

// The change waiting is not made (lib/http answers it as a save that failed). The audit hears it (RF-AU-10) without
// the layer waiting: a failure there tells nobody.
const cancel = (): void => {
  answerConfirm(false);
  showToast({ text: "No se hizo el cambio", icon: "undo-2" });
  void saveConfirmCancelled().catch(() => undefined);
};

// Back from Google with the change ready: one more touch saves it.
const Ready = (): JSX.Element => (
  <div class={styles.card}>
    <Empty icon="shield-check" iconSize="xl" title="Ya confirmaste que sos vos" badgeMotion="pop" isEntering>
      <p class={styles.sub}>El cambio quedó listo. Tocá Guardar para hacerlo.</p>
    </Empty>
    <div class={styles.actions}>
      <Button variant="plain" onClick={cancel}>
        Cancelar
      </Button>
      <Button variant="primary" icon="check" onClick={() => void repeatPendingAction()}>
        Guardar el cambio
      </Button>
    </div>
  </div>
);

// The computer: Google again, the same account; it comes back to this screen with the change ready, or to go on
// when only a preparation waits (what confirmAgain kept, written before the gate opens).
const ByGoogle = (): JSX.Element => {
  const state = frameAlerts.powerConfirm.value;
  const [isBusy, setIsBusy] = useState(false);
  const toGoogle = (): void => {
    setIsBusy(true);
    void confirmWithGoogle().then((isOnItsWay) => setIsBusy(isOnItsWay));
  };
  if (state === "ready") return <Ready />;
  return (
    <div class={styles.card}>
      <Empty icon="shield-check" iconSize="xl" title="Confirmá que sos vos" badgeMotion="pulse" isEntering>
        <p class={styles.sub}>{`${ASK} ${googleConfirmText(isOnlyPreparing())}`}</p>
      </Empty>
      {state === "otherAccount" && (
        <Notice tone="error" icon="circle-alert" isInline>
          {`Entraste con otra cuenta de Google. Usá la misma con la que estás trabajando: ${session.user.email}.`}
        </Notice>
      )}
      <div class={styles.google}>
        <GoogleButton look="blue" isBusy={isBusy} onClick={toGoogle} />
      </div>
      <Button variant="plain" onClick={cancel}>
        Cancelar
      </Button>
    </div>
  );
};

// The phone: the fingerprint again.
const ByFingerprint = (): JSX.Element => {
  const fingerprint = useFingerprintConfirm();
  return (
    <div class={styles.sheet}>
      <Empty icon="fingerprint" iconSize="xl" title="Confirmá que sos vos" badgeMotion="pulse" isEntering>
        <p class={styles.sub}>{`${ASK} Poné la huella: con una sesión robada no alcanza.`}</p>
      </Empty>
      <Button
        variant="primary"
        size="lg"
        isBlock
        icon="fingerprint"
        isBusy={fingerprint.isBusy}
        onClick={fingerprint.confirm}
      >
        Confirmar con la huella
      </Button>
      <Button variant="plain" size="lg" isBlock onClick={cancel}>
        Cancelar
      </Button>
    </div>
  );
};

// RF-US-29: before a change of power (a fixed role, the roles of an Administrador, the rol Administrador, an account
// with a fixed role) the device asks who makes it; cancelling changes nothing.
export const ConfirmLayer = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  if (!frameAlerts.powerConfirm.value) return null;
  return <Gate label="Confirmá que sos vos">{isPhone ? <ByFingerprint /> : <ByGoogle />}</Gate>;
};
