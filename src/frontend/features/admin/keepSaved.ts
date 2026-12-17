// RF-GE-02, RF-GE-05: a change already on screen is saved; if that fails, the notice stays until «Reintentar»
// saves it, and what is on screen is not lost.
import { showFailure } from "@lib/ui/Toast/showFailure";

const isSaved = (save: () => Promise<unknown>): Promise<boolean> =>
  save().then(
    () => true,
    () => false,
  );

export const keepSaved = async (
  save: () => Promise<unknown>,
  texts: { text: string; retriedText: string },
): Promise<void> => {
  if (await isSaved(save)) return;
  showFailure({ ...texts, onRetry: () => isSaved(save) });
};
