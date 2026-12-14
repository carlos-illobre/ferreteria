import type { Product } from "@shared/sell/types";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { drawings } from "./productDrawings";
import { productPhoto } from "./productPhoto";

// In the viewfinder the product stands alone, with a darker shadow (docs/ux/maqueta/fb.js art(id, true)).
const SHADOW = '<ellipse cx="24" cy="41" rx="15" ry="3" fill="#000" opacity=".25"/>';

const sceneOf = (drawing: string): string =>
  `<svg viewBox="0 0 48 48" aria-hidden="true">${SHADOW}${drawing}</svg>`;

// The simulated camera pointed at a product: it reads `code` (its own barcode by default).
export const cameraSample = (product: Product, code?: string): CameraSample => {
  const drawing = drawings[product.id as keyof typeof drawings];
  return { scene: sceneOf(drawing), photo: productPhoto(drawing), code: code ?? product.barcode ?? "" };
};
