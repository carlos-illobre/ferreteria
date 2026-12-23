// CU-12 RF-IN-07: what the new order's picker says under a supplier: its draft goes on, else its suggested products.
import { countText } from "@modules/es-ar/shared/countText";

export const supplierSub = (draft: string | undefined, suggested: number): string => {
  if (draft) return `Seguir el borrador ${draft}`;
  return suggested ? `${countText(suggested, "sugerido")} por stock mínimo` : "Sin sugeridos";
};
