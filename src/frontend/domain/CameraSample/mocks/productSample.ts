// ADR-0035 (mocks mode): a product's own camera. Updating its barcode reads a code nobody has; its photo is the
// product itself.
import type { Product } from "@shared/sell/types";
import { unknownBarcode } from "@domain/mocks/unknownBarcode";
import type { productSample as deviceSample } from "../productSample";
import { isDeviceCamera } from "./isDeviceCamera";
import { simulatedCamera } from "./simulatedCamera";

export const productSample: typeof deviceSample = (product: Product) =>
  isDeviceCamera() ? null : simulatedCamera(product, unknownBarcode);
