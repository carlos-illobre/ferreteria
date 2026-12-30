// RF-GE-02, RF-GE-05: a product's change already on screen is saved; the notice stays until «Reintentar» saves it.
import { saveOrRetry, type SaveOrRetryTexts } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";

// `what` as the notice says it: «el código de barras», «la foto», «el porcentaje», «la ubicación y el mínimo».
// `why`: the reason of a failure, when it is known; `settle`: one that trying again cannot solve.
export const saveProductChange = (
  what: string,
  save: () => Promise<unknown>,
  failures: Pick<SaveOrRetryTexts, "why" | "settle"> = {},
): Promise<void> =>
  saveOrRetry(save, { text: `No se pudo guardar ${what}`, retriedText: `Se guardó ${what}`, ...failures });
