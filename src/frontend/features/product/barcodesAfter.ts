// RF-VE-10: the product's codes as the server keeps them once a code is associated: the list's, and at most one
// associated, replaced by the new one. A code of the list, or none («Deshacer»), leaves only the list's.
import type { ProductBarcode } from "@shared/catalog/types";

export const barcodesAfter = (barcodes: ProductBarcode[], code: string | null): ProductBarcode[] => {
  const listed = barcodes.filter(({ isFromList }) => isFromList);
  const isListed = listed.some((each) => each.code === code);
  return code === null || isListed ? listed : [...listed, { code, isFromList: false }];
};
