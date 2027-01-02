// RF-AU-15, RF-AU-16, RF-GE-02: how long the activity is kept, saved from Actividad. If it cannot be saved (no
// connection, the session ended), the numbers typed stay in the window and the notice offers «Reintentar», with the
// same Idempotency-Key, so a save whose answer was lost is done once (S4 UI-6). If someone changed the numbers since
// they were shown, nothing is saved: the window closes and says so (S4 UI-6, UI-7). If the person chose not to
// confirm who acts, nothing failed and nothing is said (RF-US-29).
// The toasts from their own modules: ui-kit/client/ui/index loads every component, which needs a page.
import { HttpError } from "@lib/http/HttpError";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { AuditKeeping, AuditKeepingChange } from "@shared/audit/keepingTypes";
import { saveAuditKeeping } from "./api";

export interface KeepingSaved {
  onSaved: (saved: AuditKeeping) => void;
  // Someone changed them meanwhile: opened again, the window shows what is saved now.
  onStale: () => void;
}

const isStale = (error: unknown): boolean => error instanceof HttpError && error.code === "keeping_changed";

export const saveKeeping = (
  change: AuditKeepingChange,
  { onSaved, onStale }: KeepingSaved,
): Promise<void> => {
  const key = crypto.randomUUID();
  return saveOrRetry(
    async () => {
      const saved = await saveAuditKeeping(change, key).catch((error: unknown) => {
        if (!isStale(error)) throw error;
        showToast({ text: "Otra persona cambió cuánto se guarda la actividad: mirá los números de nuevo." });
        onStale();
        return null;
      });
      if (saved) onSaved(saved);
    },
    {
      text: "No se pudo guardar cuánto se guarda la actividad",
      retriedText: "Se guardó cuánto se guarda la actividad",
      isClosable: true,
    },
  );
};
