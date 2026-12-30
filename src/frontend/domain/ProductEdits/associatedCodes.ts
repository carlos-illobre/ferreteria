// RF-VE-10: the codes a product shows once one is associated, until the sync brings the server's: the new one first. The
// code from before again («Deshacer») leaves the codes there were, without the one undone.
import type { Product } from "@shared/sell/types";
import { codesOf } from "../BarcodeText/codesOf";

export interface AssociatedCodes {
  (products: Product[], productId: string, code: string | null): string[];
  // Its codes changed otherwise since: what was before no longer counts.
  forget: (productId: string) => void;
}

export const associatedCodes = (): AssociatedCodes => {
  const before = new Map<string, { shown: string | null; codes: string[] }>();
  const after = (products: Product[], productId: string, code: string | null): string[] => {
    const codes = products.filter(({ id }) => id === productId).flatMap(codesOf);
    const undone = before.get(productId);
    before.delete(productId);
    if (undone?.shown === code) return undone.codes;
    before.set(productId, { shown: codes[0] ?? null, codes });
    return code === null ? [] : [code, ...codes.filter((each) => each !== code)];
  };
  return Object.assign(after, { forget: (productId: string) => void before.delete(productId) });
};
