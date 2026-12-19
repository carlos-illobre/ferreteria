// RF-US-29 on the computer (ADR-0047 §8): back from Google on the screen that asked (?google=<result>), the
// confirmation opens again where it was: confirmed, ready to make the kept change with one touch; another account
// or not confirmed, asking again. The result leaves the address, so «Actualizar» does not repeat it.
import { http } from "@lib/http/http";
import { showFailure } from "@lib/ui/Toast/showFailure";
import { showToast } from "@lib/ui/Toast/showToast";
import type { GoogleConfirmResult } from "@shared/login/types";
import { takePendingAction } from "./confirmAgain";
import { findScreen } from "./findScreen";
import { frameAlerts, type PowerConfirm } from "./frame/frameAlerts";
import { screenReload } from "./screenReload";

const states: Record<GoogleConfirmResult, PowerConfirm> = {
  confirmed: "ready",
  otherAccount: "otherAccount",
  notConfirmed: "ask",
};

const SAVED = "Listo: se guardó el cambio";

export const readConfirmReturn = (): void => {
  const url = new URL(location.href);
  const result = url.searchParams.get("google") ?? "";
  if (!Object.hasOwn(states, result) || findScreen(url.pathname)?.isFrameless) return;
  frameAlerts.powerConfirm.value = states[result as GoogleConfirmResult];
  url.searchParams.delete("google");
  history.replaceState(history.state, "", url);
};

// «Guardar el cambio»: the kept action goes again, as it was; the screen then loads what changed.
export const repeatPendingAction = async (): Promise<void> => {
  frameAlerts.powerConfirm.value = null;
  const action = takePendingAction();
  const save = async (): Promise<boolean> => {
    if (!action) return true;
    const isSaved = await http.post(action.path, JSON.parse(action.body), action.key).then(
      () => true,
      () => false,
    );
    if (isSaved) screenReload.value += 1;
    return isSaved;
  };
  if (await save()) showToast({ text: SAVED, isOk: true, icon: "shield-check" });
  else showFailure({ text: "No se pudo guardar el cambio", retriedText: SAVED, onRetry: save });
};
