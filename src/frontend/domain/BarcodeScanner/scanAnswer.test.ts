// What Escanear does with a code read (RF-VE-01, RF-VE-10, RF-LP-19): the product that has it; while the device's
// catalog is not in yet, it waits; once it is, a code nobody has is unknown.
import { describe, expect, it } from "vitest";
import type { Product } from "@shared/sell/types";
import { products } from "../mocks/products";
import { scanAnswer } from "./scanAnswer";

const [known] = products.filter(({ barcode }) => barcode !== null) as [Product & { barcode: string }];
const nobodys = "7790000000000";

describe("a code read (RF-VE-01, RF-VE-10)", () => {
  it("RF-VE-01: a known code gives its product, even before the catalog is all in", () => {
    expect(scanAnswer({ code: known.barcode, products, isReady: false })).toEqual({ product: known });
    expect(scanAnswer({ code: known.barcode, products, isReady: true })).toEqual({ product: known });
  });

  it("RF-VE-10: any of a product's codes gives it, not only the one shown", () => {
    const row = { ...known, barcodes: [known.barcode, nobodys] };
    expect(scanAnswer({ code: nobodys, products: [row], isReady: true })).toEqual({ product: row });
  });

  it("RF-LP-19 RF-VE-10: a code found in no product waits while the catalog is not in", () => {
    expect(scanAnswer({ code: nobodys, products: [], isReady: false })).toBe("waiting");
  });

  it("RF-VE-10: once the catalog is in, a code nobody has is unknown", () => {
    expect(scanAnswer({ code: nobodys, products, isReady: true })).toBe("unknown");
  });
});
