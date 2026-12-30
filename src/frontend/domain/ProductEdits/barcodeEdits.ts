// RF-VE-10 RNF-08: a product's codes in a screen's list: one read and one taken off, each shown at once and saved, with its
// «Deshacer».
import type { Signal } from "@preact/signals";
import type { Product } from "@shared/sell/types";
import { codesOf } from "../BarcodeText/codesOf";
import { associateBarcode } from "./associateBarcode";
import type { ProductPatch } from "./productPatch";
import { removeBarcode } from "./removeBarcode";

export interface BarcodeEdits {
  // RF-VE-10: a barcode read stays with the product; returns its «Deshacer».
  saveBarcode: (productId: string, code: string) => () => void;
  // RF-VE-10: one of its codes taken off, with «Deshacer».
  removeBarcode: (product: Product, code: string) => void;
}

const withFirst = (codes: string[], first: string): string[] => [
  first,
  ...codes.filter((each) => each !== first),
];

// «Deshacer» of a code read: it goes, unless the product had it, and the one shown before is first again.
const withoutRead = (now: string[], read: string, before: string[]): string[] => {
  const left = now.filter((each) => each !== read || before.includes(read));
  return before[0] === undefined ? left : withFirst(left, before[0]);
};

export const barcodeEdits = (
  products: Signal<Product[]>,
  patch: (productId: string, change: ProductPatch) => void,
): BarcodeEdits => {
  const codesNow = (productId: string): string[] =>
    products.value.filter(({ id }) => id === productId).flatMap(codesOf);
  // The first one is the one shown.
  const show = (productId: string, codes: string[]): void =>
    patch(productId, { barcode: codes[0] ?? null, barcodes: codes });
  return {
    saveBarcode: (productId, code) => {
      const codes = codesNow(productId);
      const undo = associateBarcode({ productId, code, before: codes[0] ?? null });
      show(productId, withFirst(codes, code));
      return () => {
        show(productId, withoutRead(codesNow(productId), code, codes));
        undo();
      };
    },
    removeBarcode: (product, code) => {
      const codes = codesOf(product);
      const hide = (): void =>
        show(
          product.id,
          codes.filter((each) => each !== code),
        );
      const putBack = (): (() => void) => {
        const now = codesNow(product.id);
        show(product.id, codes);
        return () => show(product.id, now);
      };
      removeBarcode({ product, code, hide, putBack });
    },
  };
};
