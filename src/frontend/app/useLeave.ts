// CU-01 RNF-29: «Salir», the same from everywhere it is offered (the person's menu, the phone's «Más», Configuración): what
// is not saved goes first, or the person chooses to lose it (leaving.ts); then the session ends with all it leaves behind
// (session.signOut) and Ingreso opens. Nothing else signs anyone out (oneWayOut.test.ts).
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { askToLeave } from "./leaving";
import { session } from "./session";
import { useGo } from "./useGo";

// The notice is seen before the screen goes.
const NOTICE_MS = 900;

export const useLeave = (): (() => void) => {
  const go = useGo();
  const leave = async (): Promise<void> => {
    if (!(await askToLeave(session.collect))) return;
    session.signOut();
    showToast({ text: "Saliste de Ferrebress", icon: "log-out" });
    setTimeout(() => go("login"), NOTICE_MS);
  };
  return () => void leave();
};
