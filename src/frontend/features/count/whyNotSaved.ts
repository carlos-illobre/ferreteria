// CU-11 RF-GE-14: why «Guardar» is off, null while it is not. Saved and with nothing new typed, a second Enter saves nothing.
import type { Count } from "./createCount";

export const whyNotSaved = ({ product, isPadSaved }: Count): string | null => {
  if (!product.value) return "Primero buscá o escaneá un producto.";
  return isPadSaved.value ? "Ya está guardado. Para corregirlo, escribí otra cantidad." : null;
};
