// RF-GE-02, RF-GE-05: a change already on screen is saved; if that fails, the notice stays until «Reintentar»
// saves it, and what is on screen is not lost. RF-US-29: if the person chose not to confirm who acts, nothing
// failed: no notice, and the screen goes back to how it was (`revert`). The host says which failure that is
// (toastSettings.isCancelled, ADR-0055 §2).
import { showFailure } from "./showFailure";
import { toastSettings } from "./toastSettings";

export interface SaveOrRetryTexts {
  // What the notice says while it could not be saved, and once «Reintentar» saved it.
  text: string;
  retriedText: string;
  // Whether the notice may be closed without saving.
  isClosable?: boolean;
  // Puts the screen back as it was before the change, without saving anything.
  revert?: () => void;
  // Where it was done, when it fails later than that (sendWithUndo; S5 UI-1).
  place?: string;
  // Its Idempotency-Key, likewise.
  key?: string;
}

type Outcome = "saved" | "failed" | "cancelled";

const outcomeOf = (save: () => Promise<unknown>): Promise<Outcome> =>
  save().then(
    () => "saved",
    (error: unknown) => (toastSettings.isCancelled(error) ? "cancelled" : "failed"),
  );

// «Reintentar» cancelled leaves the notice as it is.
const isSaved = async (save: () => Promise<unknown>): Promise<boolean> => (await outcomeOf(save)) === "saved";

export const saveOrRetry = async (save: () => Promise<unknown>, options: SaveOrRetryTexts): Promise<void> => {
  const { revert, ...texts } = options;
  const outcome = await outcomeOf(save);
  if (outcome === "cancelled") revert?.();
  if (outcome !== "failed") return;
  showFailure({ ...texts, onRetry: () => isSaved(save) });
};
