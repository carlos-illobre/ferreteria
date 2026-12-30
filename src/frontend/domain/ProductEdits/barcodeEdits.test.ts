// A screen with products saves a code read and one taken off (RF-VE-10, RNF-08): shown at once, saved in order, and
// «Deshacer» of each.
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { signal, type Signal } from "@preact/signals";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockRows } from "@domain/DeviceCatalog/mocks/mockRows";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { Product } from "@shared/sell/types";
import { productEdits, type ProductEdits } from "./productEdits";
import * as api from "./productEditsApi";

vi.mock("./mocks/productEditsApi", { spy: true });

type Store = ProductEdits & { products: Signal<Product[]> };

const loaded = async (): Promise<Store> => {
  const products = signal<Product[]>(mockRows);
  return { products, ...productEdits(products) };
};
const productOf = (store: Store, id: string): Product | undefined =>
  store.products.value.find((product) => product.id === id);

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("a product's codes (RF-VE-10)", () => {
  it("RF-VE-10: the code shows at once and is saved; «Deshacer» saves none again", async () => {
    const store = await loaded();
    const undo = store.saveBarcode("p2", "7790000000017");
    expect(productOf(store, "p2")?.barcode).toBe("7790000000017");
    undo();
    expect(productOf(store, "p2")).toMatchObject({ barcode: null, barcodes: [] });
    await vi.waitFor(() =>
      expect(vi.mocked(api.saveBarcode).mock.calls).toEqual([
        ["p2", "7790000000017"],
        ["p2", null],
      ]),
    );
    expect(api.saveBarcodeRemoved).not.toHaveBeenCalled();
  });

  it("RF-VE-10 RNF-08: a code taken off goes on its own; «Deshacer» puts it back once the first save ended", async () => {
    const store = await loaded();
    store.patch("p1", { barcode: "111", barcodes: ["111", "222"] });
    const codes = (): unknown => productOf(store, "p1");
    store.removeBarcode(productOf(store, "p1") as Product, "111");
    expect(codes()).toMatchObject({ barcode: "222", barcodes: ["222"] });
    expect(lastToast()?.text).toMatch(/^Se quitó el código 111 de «.+»$/);
    store.removeBarcode(productOf(store, "p1") as Product, "222");
    expect(codes()).toMatchObject({ barcode: null, barcodes: [] });
    lastToast()?.onUndo?.();
    expect(codes()).toMatchObject({ barcode: "222", barcodes: ["222"] });
    await vi.waitFor(() =>
      expect(vi.mocked(api.saveBarcodeRemoved).mock.calls).toEqual([
        ["p1", "111", true],
        ["p1", "222", true],
        ["p1", "222", false],
      ]),
    );
  });

  it("RF-VE-10: «Deshacer» of a code read that had been taken off takes it off again, then brings the one before", async () => {
    const store = await loaded();
    store.patch("p1", { barcode: "111", barcodes: ["111"] });
    vi.mocked(api.saveBarcode).mockResolvedValueOnce({ version: 1, wasRemoved: true });
    store.saveBarcode("p1", "222")();
    await vi.waitFor(() => expect(api.saveBarcode).toHaveBeenLastCalledWith("p1", "111"));
    expect(vi.mocked(api.saveBarcodeRemoved).mock.calls).toEqual([["p1", "222", true]]);
  });

  it("RF-VE-10: «Deshacer» of a code the product already had leaves both, in their order", async () => {
    const store = await loaded();
    store.patch("p1", { barcode: "111", barcodes: ["111", "222"] });
    store.saveBarcode("p1", "222")();
    expect(productOf(store, "p1")).toMatchObject({ barcode: "111", barcodes: ["111", "222"] });
  });

  it("RF-VE-10: «Deshacer» of a code read takes it off again", async () => {
    const store = await loaded();
    store.patch("p1", { barcode: "111", barcodes: ["111"] });
    store.saveBarcode("p1", "222")();
    expect(productOf(store, "p1")).toMatchObject({ barcode: "111", barcodes: ["111"] });
  });

  it("RF-VE-10: «Deshacer» of a code read, once its code was taken off, leaves none", async () => {
    const store = await loaded();
    store.patch("p1", { barcode: null, barcodes: [] });
    const undo = store.saveBarcode("p1", "222");
    store.removeBarcode(productOf(store, "p1") as Product, "222");
    undo();
    expect(productOf(store, "p1")).toMatchObject({ barcode: null, barcodes: [] });
  });

  it("RF-VE-10: a code read goes first; the ones it had are still there", async () => {
    const store = await loaded();
    store.patch("p1", { barcode: "111", barcodes: ["111"] });
    store.saveBarcode("p1", "222");
    expect(productOf(store, "p1")).toMatchObject({ barcode: "222", barcodes: ["222", "111"] });
  });
});
