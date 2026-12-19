// What tapping a product's photo does (docs/ux/lineamientos.md, «Acciones y campos»): enlarge it, or take the
// first one. Taking it asks for «Cambiar productos» (RF-US-22): without it, a product without a photo is only a
// picture, not a button.
import { canDo } from "@domain/Access/canDo";
import type { Product } from "@shared/sell/types";

export interface PhotoTap {
  tip?: string;
  label?: string;
  onClick?: () => void;
}

export const photoTap = (product: Product, onClick: () => void): PhotoTap => {
  if (product.photoUrl)
    return { tip: "Ver la foto", label: `Foto de ${product.name}: tocá para verla grande`, onClick };
  if (!canDo("products.edit")) return {};
  return { tip: "Sacarle una foto", label: `Sacarle una foto a ${product.name}`, onClick };
};
