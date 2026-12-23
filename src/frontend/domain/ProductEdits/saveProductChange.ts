// RF-GE-02, RF-GE-05: a product's change already on screen is saved; the notice stays until «Reintentar» saves it.
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";

// `what` as the notice says it: «el código de barras», «la foto», «el porcentaje», «la ubicación y el mínimo».
export const saveProductChange = (what: string, save: () => Promise<unknown>): Promise<void> =>
  saveOrRetry(save, { text: `No se pudo guardar ${what}`, retriedText: `Se guardó ${what}` });
