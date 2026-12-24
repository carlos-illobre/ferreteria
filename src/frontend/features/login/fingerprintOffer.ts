// RF-US-02, RF-US-09, RF-US-29: approving the computer takes this phone's fingerprint (ADR-0031 §4). A phone with none
// registered gets a notice with «Registrar huella»: the same registration as after Google (CU-01 «la primera
// vez»), right there. Once saved, the user scans the computer's code again; nothing resumes by itself.
import type { CodePurpose } from "@modules/signin/shared/types";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { googleTrip } from "./googleTrip";
import { registerFingerprint } from "./registerFingerprint";

// RF-US-33: Google was too long ago. Back from it, the phone registers the fingerprint and opens the camera again.
const askForGoogle = (): void => {
  showToast({
    text: "Para registrar tu huella, entrá de nuevo con Google en este celular.",
    icon: "fingerprint",
    action: { label: "Entrar con Google", icon: "log-in", onClick: () => googleTrip.start("scan") },
  });
};

const register = async (): Promise<void> => {
  const outcome = await registerFingerprint();
  if (outcome === "google") askForGoogle();
  if (outcome !== "saved") return;
  showToast({
    text: "Listo: tu huella quedó registrada. Escaneá el código de nuevo.",
    isOk: true,
    icon: "fingerprint",
  });
};

const why: Record<CodePurpose, string> = {
  enter: "Para hacer entrar a la compu",
  confirm: "Para confirmar el cambio",
};

export const offerFingerprint = (purpose: CodePurpose): void => {
  showToast({
    text: `${why[purpose]}, primero registrá tu huella en este celular.`,
    icon: "fingerprint",
    action: { label: "Registrar huella", icon: "fingerprint", onClick: () => void register() },
  });
};
