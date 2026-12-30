// CU-01 RNF-29: «Salir», the same from everywhere it is offered (the person's menu, the phone's «Más», Configuración): what
// is not saved goes first, or the person chooses to lose it (leaving.ts); then the session ends with all it leaves behind
// (session.signOut) and Ingreso opens, on a page loaded again (openFresh). Nothing else signs anyone out (oneWayOut.test.ts).
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { entryNotices } from "@features/login/keptNotices";
import { openFresh } from "@features/login/openFresh";
import { leaveGuard } from "@lib/router/leaveGuard";
import { offlineSales } from "@domain/Offline/offlineSales";
import { askToLeave, type Collect } from "./leaving";
import { askOfflineLeave } from "./leavingOffline";
import { session } from "./session";

// The notice is seen before the screen goes.
const NOTICE_MS = 900;

// RF-SC-23: what waits on this device goes too, while «Guardando antes de salir» shows if it takes a while.
const collectAll: Collect = async (act) => {
  const items = await session.collect(act);
  await offlineSales.settle();
  return items;
};

export const useLeave = (): (() => void) => {
  const leave = async (): Promise<void> => {
    if (!(await askToLeave(collectAll)) || !(await askOfflineLeave())) return;
    session.signOut();
    showToast(entryNotices.left);
    setTimeout(() => void openFresh(import.meta.env.BASE_URL), NOTICE_MS);
  };
  // RF-GE-13: what a screen has not saved is asked about first.
  return () => leaveGuard.leave(() => void leave());
};
