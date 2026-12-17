// RF-GE-02, RF-GE-05: a change already on screen is saved; if that fails, the notice stays until «Reintentar»
// saves it, and what is on screen is not lost.
import { showFailure } from "./showFailure";

export interface SaveOrRetryTexts {
  // What the notice says while it could not be saved, and once «Reintentar» saved it.
  text: string;
  retriedText: string;
}

const isSaved = (save: () => Promise<unknown>): Promise<boolean> =>
  save().then(
    () => true,
    () => false,
  );

export const saveOrRetry = async (save: () => Promise<unknown>, texts: SaveOrRetryTexts): Promise<void> => {
  if (await isSaved(save)) return;
  showFailure({ ...texts, onRetry: () => isSaved(save) });
};
