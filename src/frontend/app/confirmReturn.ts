// RF-US-29 on the computer (ADR-0047 §8): back from Google on the screen that asked (?google=<result>), the
// confirmation opens again where it was: confirmed, ready to make the kept change with one touch; another account
// or not confirmed, asking again. With nothing kept (a link, Back from Google) nothing opens. The result leaves the
// address, so «Actualizar» does not repeat it.
import { http } from "@lib/http/http";
import { HttpError } from "@lib/http/HttpError";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { googleConfirmResult } from "@modules/signin/shared/googleResult";
import type { GoogleConfirmResult } from "@modules/signin/shared/types";
import { hasPendingActions, isOnlyPreparing, takePendingActions } from "./confirmAgain";
import { findScreen } from "./findScreen";
import { frameAlerts, type PowerConfirm } from "./frame/frameAlerts";
import { screenReload } from "./screenReload";

const states: Record<GoogleConfirmResult, PowerConfirm> = {
  confirmed: "ready",
  otherAccount: "otherAccount",
  notConfirmed: "ask",
};

const SAVED = "Listo: se guardó el cambio";

// Only what this tab sent to Google opens again. Confirmed when it only prepared an action that is never kept
// (http.prepare): the session is confirmed, nothing was saved and nothing is said; the screen goes on by itself.
const open = (result: GoogleConfirmResult): void => {
  if (!hasPendingActions()) return;
  if (result === "confirmed" && isOnlyPreparing()) takePendingActions();
  else frameAlerts.powerConfirm.value = states[result];
};

export const readConfirmReturn = (): void => {
  const url = new URL(location.href);
  const result = googleConfirmResult(Object.fromEntries(url.searchParams));
  if (result === null || findScreen(url.pathname)?.isFrameless) return;
  open(result);
  url.searchParams.delete("google");
  history.replaceState(history.state, "", url);
};

const isCancelled = (error: unknown): boolean => error instanceof HttpError && error.kind === "cancelled";

// «Guardar el cambio»: the kept actions go again, as they were, in turn; the screen then loads what changed. Not
// confirmed again (the confirmation ran out and the person cancelled), the gate already said «No se hizo el cambio».
export const repeatPendingAction = async (): Promise<void> => {
  frameAlerts.powerConfirm.value = null;
  const actions = takePendingActions();
  const save = async (): Promise<boolean> => {
    await http.again(actions);
    screenReload.value += 1;
    return true;
  };
  const failed = (error: unknown): void => {
    if (isCancelled(error)) return;
    showFailure({
      text: "No se pudo guardar el cambio",
      retriedText: SAVED,
      onRetry: () => save().catch(() => false),
    });
  };
  await save().then(() => showToast({ text: SAVED, isOk: true, icon: "shield-check" }), failed);
};
