// CU-01 RF-US-02: why the sign-in did not go in, in the app's toast (the same one that tells the phone an account is not
// authorized). A fingerprint the user cancelled says nothing: they know.
import { showToast } from "@lib/ui/Toast/showToast";
import type { ToastItem } from "@lib/ui/Toast/toastList";

export type SignInProblem =
  | "failed"
  | "limited"
  | "offline"
  | "fingerprint"
  | "register"
  | "phone"
  | "code"
  | "computer"
  | "noFingerprint";

const notices: Record<SignInProblem, Omit<ToastItem, "id">> = {
  failed: { text: "No se pudo entrar con Google. Probá de nuevo.", icon: "circle-x" },
  // ADR-0031 §8: 10 failed attempts in 15 minutes from this address.
  limited: { text: "Demasiados intentos. Esperá unos minutos y probá de nuevo.", icon: "hourglass" },
  offline: { text: "Sin conexión. Probá de nuevo cuando vuelva.", icon: "wifi-off" },
  fingerprint: { text: "No se pudo entrar con la huella. Probá de nuevo.", icon: "fingerprint" },
  register: { text: "No se pudo registrar la huella. Probá de nuevo.", icon: "fingerprint" },
  // RF-US-02 on the phone: it has no session (or nothing to unlock with), the code no longer serves (or is no
  // computer's code), or the computer could not go in for any other reason.
  phone: { text: "Primero entrá en este celular con Google y tu huella.", icon: "fingerprint" },
  code: { text: "Ese código ya no sirve. Escaneá el que muestra la compu ahora.", icon: "qr-code" },
  computer: { text: "No se pudo hacer entrar a la compu. Probá de nuevo.", icon: "monitor-smartphone" },
  // ADR-0031 §4: approving the computer takes a fresh fingerprint, and this phone has none registered.
  noFingerprint: {
    text: "Este celular todavía no tiene tu huella. Registrala y después escaneá el código de nuevo.",
    icon: "fingerprint",
  },
};

export const signInNotice = (problem: SignInProblem): void => {
  showToast(notices[problem]);
};
