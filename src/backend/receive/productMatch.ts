// ADR-0034 §4: a line read from a delivery note linked to a product of its supplier, without AI: by the supplier's
// code, then by barcode, then by the words of the text among that supplier's products. null: none is near enough,
// so it becomes a provisional product (RF-CO-08).
import { closestProduct } from "./closestProduct";

export interface SupplierProduct {
  id: string;
  code: string | null;
  name: string;
  brand: string | null;
  searchText: string;
  unitsPerPack: number | null;
  barcodes: string[];
}

export interface ReadLine {
  code: string | null;
  text: string;
}

// Part of the read words a product must have.
const NEAR_ENOUGH = 0.6;

const sameCode = (one: string, other: string): boolean =>
  one.replace(/\s+/g, "").toUpperCase() === other.replace(/\s+/g, "").toUpperCase();

const byWords = (products: SupplierProduct[], text: string): SupplierProduct | null => {
  const closest = closestProduct(products, text);
  return closest && closest.score >= NEAR_ENOUGH ? closest.product : null;
};

export const productMatch = (products: SupplierProduct[], line: ReadLine): SupplierProduct | null => {
  const { code } = line;
  if (code !== null && code.trim()) {
    const found =
      products.find((product) => product.code !== null && sameCode(product.code, code)) ??
      products.find((product) => product.barcodes.some((barcode) => sameCode(barcode, code)));
    if (found) return found;
  }
  return byWords(products, line.text);
};
