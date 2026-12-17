// CU-01: why the sign-in did not go in, in the app's toast (the same one that tells the phone an account is not
// authorized). A fingerprint the user cancelled says nothing: they know.
import { showToast } from "@lib/ui/Toast/showToast";
import type { ToastItem } from "@lib/ui/Toast/toastList";

export type SignInProblem = "failed" | "limited" | "offline" | "fingerprint" | "register";

const notices: Record<SignInProblem, Omit<ToastItem, "id">> = {
  failed: { text: "No se pudo entrar con Google. Probá de nuevo.", icon: "circle-x" },
  // ADR-0031 §8: 10 failed attempts in 15 minutes from this address.
  limited: { text: "Demasiados intentos. Esperá unos minutos y probá de nuevo.", icon: "hourglass" },
  offline: { text: "Sin conexión. Probá de nuevo cuando vuelva.", icon: "wifi-off" },
  fingerprint: { text: "No se pudo entrar con la huella. Probá de nuevo.", icon: "fingerprint" },
  register: { text: "No se pudo registrar la huella. Probá de nuevo.", icon: "fingerprint" },
};

export const signInNotice = (problem: SignInProblem): void => {
  showToast(notices[problem]);
};
