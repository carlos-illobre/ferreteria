// What tapping a product's photo does: enlarge it, or take the first one (docs/ux/lineamientos.md,
// «Acciones y campos»: tapping the thumbnail enlarges the photo; without one it opens the camera).
import type { Product } from "@shared/sell/types";

export const photoLabels = (product: Product): { tip: string; label: string } =>
  product.photoUrl
    ? { tip: "Ver la foto", label: `Foto de ${product.name}: tocá para verla grande` }
    : { tip: "Sacarle una foto", label: `Sacarle una foto a ${product.name}` };
