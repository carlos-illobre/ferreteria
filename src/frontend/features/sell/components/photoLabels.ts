import type { Product } from "@shared/sell/types";

// What tapping a product's photo does: take one, or another one (docs/ux/maqueta/fb.js FB.thumb).
export const photoLabels = (product: Product): { tip: string; label: string } =>
  product.photoUrl
    ? { tip: "Sacarle otra foto", label: `Foto de ${product.name}: tocá para sacarle otra` }
    : { tip: "Sacarle una foto", label: `Sacarle una foto a ${product.name}` };
