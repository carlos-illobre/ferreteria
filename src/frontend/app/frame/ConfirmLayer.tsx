// RF-US-29
import type { JSX } from "preact";
import { Gate, showToast, useViewport } from "@modules/ui-kit/client/ui/index";
import { saveConfirmCancelled } from "@features/login/api";
import { answerConfirm } from "../confirmAgain";
import { ConfirmByFingerprint } from "./ConfirmByFingerprint";
import { ConfirmByPhone } from "./ConfirmByPhone";
import { frameAlerts } from "./frameAlerts";

// The change waiting is not made (lib/http answers it as a save that failed). The audit hears it (RF-AU-10) without
// the layer waiting: a failure there tells nobody.
const cancel = (): void => {
  answerConfirm(false);
  showToast({ text: "No se hizo el cambio", icon: "undo-2" });
  void saveConfirmCancelled().catch(() => undefined);
};

// RF-US-29: before a change of power (a fixed role, the roles of an Administrador, the rol Administrador, an account
// with a fixed role) the device asks who makes it; cancelling changes nothing.
export const ConfirmLayer = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  if (!frameAlerts.isConfirmAsked.value) return null;
  return (
    <Gate label="Confirmá que sos vos">
      {isPhone ? <ConfirmByFingerprint onCancel={cancel} /> : <ConfirmByPhone onCancel={cancel} />}
    </Gate>
  );
};
