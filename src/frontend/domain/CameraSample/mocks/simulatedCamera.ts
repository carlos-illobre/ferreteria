// ADR-0035 (mocks mode): the simulated camera pointed at a product, standing for the device's camera.
import type { Product } from "@shared/sell/types";
import { drawings } from "@domain/mocks/productDrawings";
import { productPhoto } from "@domain/mocks/productPhoto";
import type { CameraSample } from "../CameraSample";

// In the viewfinder the product stands alone, with a darker shadow.
const SHADOW = '<ellipse cx="24" cy="41" rx="15" ry="3" fill="#000" opacity=".25"/>';

const sceneOf = (drawing: string): string =>
  `<svg viewBox="0 0 48 48" aria-hidden="true">${SHADOW}${drawing}</svg>`;

// It shows `product`, photographs it and reads `code` (its own barcode by default).
export const simulatedCamera = (product: Product, code?: string): CameraSample => {
  const drawing = drawings[product.id as keyof typeof drawings];
  return { scene: sceneOf(drawing), photo: productPhoto(drawing), code: code ?? product.barcode ?? "" };
};
