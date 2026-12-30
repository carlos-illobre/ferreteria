// CU-01 RF-US-02: why the sign-in did not go in, in the app's toast (the same one that tells the phone an account is not
// authorized). A fingerprint the user cancelled says nothing: they know.
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { ToastItem } from "@modules/ui-kit/client/ui/Toast/toastList";

export type SignInProblem =
  | "failed"
  | "limited"
  | "offline"
  | "fingerprint"
  | "register"
  | "code"
  | "computer"
  | "googleAgain"
  | "confirm"
  | "denied"
  | "otherAccount"
  | "confirmComputer"
  | "connect"
  | "phoneInUse";

const notices: Record<SignInProblem, Omit<ToastItem, "id">> = {
  failed: { text: "No se pudo entrar con Google. Probá de nuevo.", icon: "circle-x" },
  // ADR-0031 §8: 10 failed attempts in 15 minutes from this address.
  limited: { text: "Demasiados intentos. Esperá unos minutos y probá de nuevo.", icon: "hourglass" },
  offline: { text: "Sin conexión. Probá de nuevo cuando vuelva.", icon: "wifi-off" },
  fingerprint: { text: "No se pudo entrar con la huella. Probá de nuevo.", icon: "fingerprint" },
  register: { text: "No se pudo registrar la huella. Probá de nuevo.", icon: "fingerprint" },
  // RF-US-09: registering takes the phone's session unlocked today; Google unlocks it again.
  googleAgain: {
    text: "Para registrar tu huella, entrá de nuevo con Google en este celular.",
    icon: "fingerprint",
  },
  // RF-US-02 on the phone: the code no longer serves (or is no computer's code), or the computer could not go in for
  // any other reason.
  code: { text: "Ese código ya no sirve. Escaneá el que muestra la compu ahora.", icon: "qr-code" },
  computer: { text: "No se pudo hacer entrar a la compu. Probá de nuevo.", icon: "monitor-smartphone" },
  // RF-US-29: the fingerprint again before a change of power did not go through.
  confirm: { text: "No se pudo confirmar con la huella. Probá de nuevo.", icon: "fingerprint" },
  // CU-01 step 2: the Google account of whoever puts it is not (or no longer) authorized.
  denied: {
    text: "Esa cuenta no está autorizada. Pedile a alguien del negocio que la agregue.",
    icon: "shield-x",
  },
  // RF-US-29: the phone read the code of a computer where someone else is in.
  otherAccount: {
    text: "Esa compu está con otra cuenta. Se confirma con el celular de esa cuenta.",
    icon: "circle-alert",
  },
  confirmComputer: { text: "No se pudo confirmar el cambio de la compu. Probá de nuevo.", icon: "shield-x" },
  // RF-US-06: the phone read the code that connects it.
  connect: { text: "No se pudo conectar el celular. Probá de nuevo.", icon: "smartphone" },
  phoneInUse: {
    text: "En este celular está otra persona. Para conectarlo, tiene que salir y entrar vos.",
    icon: "circle-alert",
  },
};

export const signInNotice = (problem: SignInProblem): void => {
  showToast(notices[problem]);
};
