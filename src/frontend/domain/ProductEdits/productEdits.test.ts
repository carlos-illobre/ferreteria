// A screen with products (Productos, Vender, Inventario, Pedidos) saves a barcode and a photo (RF-VE-10, RF-IN-11,
// RNF-08, RF-GE-02; ADR-0026 §3): shown at once, saved in order, kept on screen when the save fails, and «Deshacer»
// of a photo whose file is gone.
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { signal, type Signal } from "@preact/signals";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockRows } from "@domain/DeviceCatalog/mocks/mockRows";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { toastList, type ToastFailure } from "@modules/ui-kit/client/ui/Toast/toastList";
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
const failed = (): ToastFailure => lastToast()?.failure as ToastFailure;
const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];

afterEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.getPhoto).mockImplementation(async () => new Blob());
  toastList.value = [];
});

describe("a barcode and a photo (RF-VE-10, RF-IN-11)", () => {
  it("RF-VE-10: the code shows at once and is saved; «Deshacer» saves none again", async () => {
    const store = await loaded();
    store.saveBarcode("p2", "7790000000017");
    expect(productOf(store, "p2")?.barcode).toBe("7790000000017");
    store.saveBarcode("p2", null);
    expect(vi.mocked(api.saveBarcode).mock.calls).toEqual([
      ["p2", "7790000000017"],
      ["p2", null],
    ]);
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

  it("RF-VE-10: «Deshacer» of a code read takes it off again", async () => {
    const store = await loaded();
    store.patch("p1", { barcode: "111", barcodes: ["111"] });
    store.saveBarcode("p1", "222");
    store.saveBarcode("p1", "111");
    expect(productOf(store, "p1")).toMatchObject({ barcode: "111", barcodes: ["111"] });
  });

  it("RF-VE-10: «Deshacer» of a code read, once its code was taken off, leaves none", async () => {
    const store = await loaded();
    store.patch("p1", { barcode: null, barcodes: [] });
    store.saveBarcode("p1", "222");
    store.removeBarcode(productOf(store, "p1") as Product, "222");
    store.saveBarcode("p1", null);
    expect(productOf(store, "p1")).toMatchObject({ barcode: null, barcodes: [] });
  });

  it("RF-VE-10: a code read goes first; the ones it had are still there", async () => {
    const store = await loaded();
    store.patch("p1", { barcode: "111", barcodes: ["111"] });
    store.saveBarcode("p1", "222");
    expect(productOf(store, "p1")).toMatchObject({ barcode: "222", barcodes: ["222", "111"] });
  });

  it("RF-IN-11: the photo shows at once, small too, and its image is saved", async () => {
    const store = await loaded();
    const image = new Blob(["new"]);
    vi.mocked(api.getPhoto).mockResolvedValueOnce(image);
    store.savePhoto("p2", "blob:photo");
    expect(productOf(store, "p2")).toMatchObject({ photoUrl: "blob:photo", thumbUrl: "blob:photo" });
    await vi.waitFor(() => expect(vi.mocked(api.savePhoto).mock.calls[0]?.[1]).toBe(image));
    store.savePhoto("p2", null);
    await vi.waitFor(() => expect(api.savePhoto).toHaveBeenLastCalledWith("p2", null));
  });

  it("RNF-08, ADR-0026 §3: «Deshacer» uploads the photo before again, though its file is gone", async () => {
    const store = await loaded();
    const old = productOf(store, "p1")?.photoUrl as string;
    const [before, after] = [new Blob(["before"]), new Blob(["after"])];
    let isGone = false;
    vi.mocked(api.getPhoto).mockImplementation(async (url) => {
      if (url !== old) return after;
      if (isGone) throw new Error("404");
      isGone = true;
      return before;
    });
    store.savePhoto("p1", "blob:new");
    await vi.waitFor(() => expect(api.savePhoto).toHaveBeenCalledTimes(1));
    store.savePhoto("p1", old);
    store.savePhoto("p1", "blob:new");
    await vi.waitFor(() => expect(api.savePhoto).toHaveBeenCalledTimes(3));
    expect(vi.mocked(api.savePhoto).mock.calls.map(([, image]) => image)).toEqual([after, before, after]);
    expect(vi.mocked(api.savePhoto).mock.calls[1]?.[1]).toBe(before);
    expect(vi.mocked(api.getPhoto).mock.calls.filter(([url]) => url === old)).toHaveLength(1);
  });

  it("RF-IN-11: a photo before that could not be kept is asked for again on «Deshacer»", async () => {
    const store = await loaded();
    const old = productOf(store, "p1")?.photoUrl as string;
    const before = new Blob(["before"]);
    let isOffline = true;
    vi.mocked(api.getPhoto).mockImplementation(async (url) => {
      if (url !== old) return new Blob();
      if (!isOffline) return before;
      isOffline = false;
      throw new Error("offline");
    });
    store.savePhoto("p1", "blob:new");
    store.savePhoto("p1", old);
    await vi.waitFor(() => expect(api.savePhoto).toHaveBeenCalledTimes(2));
    expect(vi.mocked(api.savePhoto).mock.calls[1]?.[1]).toBe(before);
  });

  it.each(failures)("RF-GE-02: a code not saved (%s) stays on screen, with «Reintentar»", async (kind) => {
    const store = await loaded();
    vi.mocked(api.saveBarcode).mockRejectedValueOnce(httpFailure(kind));
    store.saveBarcode("p5", "111");
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo guardar el código de barras"));
    expect(productOf(store, "p5")?.barcode).toBe("111");
    expect([await failed().onRetry(), failed().retriedText]).toEqual([true, "Se guardó el código de barras"]);
  });

  it.each(failures)(
    "RF-GE-02: a photo not saved (%s) stays on screen; «Reintentar» may fail again",
    async (kind) => {
      const store = await loaded();
      vi.mocked(api.savePhoto)
        .mockRejectedValueOnce(httpFailure(kind))
        .mockRejectedValueOnce(httpFailure(kind));
      store.savePhoto("p5", "blob:photo");
      await vi.waitFor(() => expect(lastToast()?.text).toMatch(/^No se pudo guardar la foto/));
      expect(await failed().onRetry()).toBe(false);
      expect(productOf(store, "p5")?.photoUrl).toBe("blob:photo");
    },
  );
});
