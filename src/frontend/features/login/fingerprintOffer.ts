// RF-US-02, RF-US-09: approving the computer takes this phone's fingerprint (ADR-0031 §4). A phone with none
// registered gets a notice with «Registrar huella»: the same registration as after Google (CU-01 «la primera
// vez»), right there. Once saved, the user scans the computer's code again; nothing resumes by itself.
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { registerFingerprint } from "./registerFingerprint";

const register = async (): Promise<void> => {
  if (!(await registerFingerprint())) return;
  showToast({
    text: "Listo: tu huella quedó registrada. Escaneá el código de nuevo.",
    isOk: true,
    icon: "fingerprint",
  });
};

export const offerFingerprint = (): void => {
  showToast({
    text: "Para hacer entrar a la compu, primero registrá tu huella en este celular.",
    icon: "fingerprint",
    action: { label: "Registrar huella", icon: "fingerprint", onClick: () => void register() },
  });
};
