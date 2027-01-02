// RF-US-24 RF-GE-05 (S5 UI-1): the same account lost a permission. What it did on a screen it can no longer open, and
// still waits for its «Deshacer» or for «Reintentar», goes unsent (the server would refuse it, and take it for a
// request the screen never offers); the person is told with the gate's words for a change not made.
import { canAny } from "@modules/access/shared/can";
import type { PermissionId } from "@modules/access/shared/types";
import { dropGone } from "@modules/ui-kit/client/ui/Toast/dropGone";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { menuEntryOf } from "./menuEntryOf";

// RF-EM-07: at Sugerencias, whoever reviewed the reports loses what they did there; whoever never did, nothing.
const isLost = (
  place: string,
  now: ReadonlySet<PermissionId>,
  before: ReadonlySet<PermissionId>,
): boolean => {
  const entry = menuEntryOf(place);
  if (!entry?.permissions.length || canAny(now, entry.permissions)) return false;
  return !entry.isForAnyone || canAny(before, entry.permissions);
};

export const dropLost = (now: ReadonlySet<PermissionId>, before: ReadonlySet<PermissionId>): void => {
  if (dropGone((place) => isLost(place, now, before)) > 0)
    showToast({ text: "No se hizo el cambio", icon: "undo-2" });
};
