// RF-AU-15, RF-AU-16, RF-GE-02: how long the activity is kept, saved from Administración. If it cannot be saved (no
// connection, the session ended), the numbers typed stay in the window and the notice offers «Reintentar»; if the
// person chose not to confirm who acts, nothing failed and nothing is said (RF-US-29).
// The toasts from their own module: ui-kit/client/ui/index loads every component, which needs a page.
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import type { AuditKeeping, AuditKeepingChange } from "@shared/audit/keepingTypes";
import { saveAuditKeeping } from "./api";

export const saveKeeping = (
  change: AuditKeepingChange,
  onSaved: (saved: AuditKeeping) => void,
): Promise<void> =>
  saveOrRetry(
    async () => {
      const saved = await saveAuditKeeping(change);
      if (saved) onSaved(saved);
    },
    {
      text: "No se pudo guardar cuánto se guarda la actividad",
      retriedText: "Se guardó cuánto se guarda la actividad",
      isClosable: true,
    },
  );
