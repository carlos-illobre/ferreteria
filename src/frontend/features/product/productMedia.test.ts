// A product's own screen saves a barcode and a photo (RF-VE-10, RF-IN-11, RNF-08, RF-GE-02; ADR-0026 §3): shown
// at once, saved in order, kept on screen when the save fails, and «Deshacer» of a photo whose file is gone.
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as editsApi from "@domain/ProductEdits/productEditsApi";
import * as api from "./api";
import { createProductRecord } from "./createProductRecord";
import { productRecordActions } from "./productRecordActions";
import type { ProductRecordStore } from "./ProductRecordContext";

vi.mock("./mocks/api", { spy: true });
vi.mock("@domain/ProductEdits/mocks/productEditsApi", { spy: true });

const loaded = async (id = "p2"): Promise<ProductRecordStore> => {
  const data = await api.getProductData(id);
  if (!data) throw new Error(`No mock product ${id}`);
  const store = createProductRecord(data);
  return { ...store, ...productRecordActions(store) };
};
const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];

afterEach(() => {
  vi.clearAllMocks();
  vi.mocked(editsApi.getPhoto).mockImplementation(async () => new Blob());
  toastList.value = [];
});

describe("a barcode and a photo (RF-VE-10, RF-IN-11)", () => {
  it("RF-VE-10: a code read replaces the one associated before and is saved", async () => {
    const store = await loaded("p3");
    store.saveBarcode("111");
    expect(store.file.value.barcodes).toEqual([
      { code: "7798123456789", isFromList: true },
      { code: "111", isFromList: false },
    ]);
    expect(store.file.value.product.barcode).toBe("111");
    expect(editsApi.saveBarcode).toHaveBeenCalledWith("p3", "111");
  });

  it("RF-VE-10: a code of the list leaves only the list's codes; «Deshacer» brings back the one associated", async () => {
    const store = await loaded("p3");
    // The one associated is the one shown.
    const { barcodes } = store.file.value;
    const barcode = "7791004522103";
    store.file.value = { ...store.file.value, product: { ...store.file.value.product, barcode } };
    const undo = store.saveBarcode("7798123456789");
    expect(store.file.value.barcodes).toEqual([{ code: "7798123456789", isFromList: true }]);
    expect(store.file.value.product.barcode).toBe("7798123456789");
    undo();
    expect(store.file.value).toMatchObject({ barcodes, product: { barcode } });
  });

  it("RF-VE-10: without codes of the list, «Deshacer» leaves it without code", async () => {
    const store = await loaded("p2");
    store.saveBarcode("111")();
    expect([store.file.value.barcodes, store.file.value.product.barcode]).toEqual([[], null]);
  });

  it.each(failures)("RF-GE-02: a code not saved (%s) stays on screen, with «Reintentar»", async (kind) => {
    const store = await loaded("p2");
    vi.mocked(editsApi.saveBarcode).mockRejectedValueOnce(httpFailure(kind));
    store.saveBarcode("111");
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo guardar el código de barras"));
    expect(store.file.value.product.barcode).toBe("111");
  });

  it("RF-VE-10 RNF-08: each code is taken off on its own; the one shown is another then; «Deshacer» puts it back", async () => {
    const store = await loaded("p2");
    const barcodes = [
      { code: "111", isFromList: true },
      { code: "222", isFromList: false },
    ];
    const product = { ...store.file.value.product, barcode: "222" };
    store.file.value = { ...store.file.value, barcodes, product };
    store.removeBarcode("222");
    expect(store.file.value).toMatchObject({ barcodes: [barcodes[0]], product: { barcode: "111" } });
    lastToast()?.onUndo?.();
    expect(store.file.value).toMatchObject({ barcodes, product: { barcode: "222" } });
    store.removeBarcode("111");
    expect(store.file.value).toMatchObject({ barcodes: [barcodes[1]], product: { barcode: "222" } });
    store.removeBarcode("222");
    expect(store.file.value).toMatchObject({ barcodes: [], product: { barcode: null } });
  });

  it("RF-VE-10: «Deshacer» of a code that is gone leaves the codes there were just before", async () => {
    const store = await loaded("p2");
    store.saveBarcode("111");
    store.removeBarcode("111");
    const undo = lastToast()?.onUndo;
    store.saveBarcode("222");
    const now = store.file.value;
    const gone = new HttpError({ kind: "saveFailed", status: 409, code: "barcode_gone", message: "" });
    vi.mocked(editsApi.saveBarcodeRemoved).mockRejectedValueOnce(gone);
    undo?.();
    await vi.waitFor(() => expect(lastToast()?.text).toMatch(/^No se pudo deshacer/));
    expect(store.file.value).toEqual(now);
  });

  it("RF-IN-11: the photo shows at once and its image is saved; «Deshacer» saves none", async () => {
    const store = await loaded("p2");
    const image = new Blob(["new"]);
    vi.mocked(editsApi.getPhoto).mockResolvedValueOnce(image);
    store.savePhoto("blob:photo");
    expect(store.file.value.product.photoUrl).toBe("blob:photo");
    await vi.waitFor(() => expect(editsApi.savePhoto).toHaveBeenCalledWith("p2", image));
    store.savePhoto(null);
    await vi.waitFor(() => expect(editsApi.savePhoto).toHaveBeenLastCalledWith("p2", null));
  });

  it("RNF-08, ADR-0026 §3: «Deshacer» uploads the photo before again, though its file is gone", async () => {
    const store = await loaded("p1");
    const old = store.file.value.product.photoUrl as string;
    const [before, after] = [new Blob(["before"]), new Blob(["after"])];
    let isGone = false;
    vi.mocked(editsApi.getPhoto).mockImplementation(async (url) => {
      if (url !== old) return after;
      if (isGone) throw new Error("404");
      isGone = true;
      return before;
    });
    store.savePhoto("blob:new");
    store.savePhoto(old);
    await vi.waitFor(() => expect(editsApi.savePhoto).toHaveBeenCalledTimes(2));
    expect(vi.mocked(editsApi.savePhoto).mock.calls.map(([, image]) => image)).toEqual([after, before]);
  });

  it("RF-IN-11: a photo before that could not be kept is asked for again on «Deshacer»", async () => {
    const store = await loaded("p1");
    const old = store.file.value.product.photoUrl as string;
    const before = new Blob(["before"]);
    vi.mocked(editsApi.getPhoto).mockRejectedValueOnce(new Error("offline")).mockResolvedValue(before);
    store.savePhoto("blob:new");
    store.savePhoto(old);
    await vi.waitFor(() => expect(editsApi.savePhoto).toHaveBeenCalledTimes(2));
    expect(vi.mocked(editsApi.savePhoto).mock.calls[1]?.[1]).toBe(before);
  });

  it.each(failures)("RF-GE-02: a photo not saved (%s) stays on screen, with «Reintentar»", async (kind) => {
    const store = await loaded("p2");
    vi.mocked(editsApi.savePhoto).mockRejectedValueOnce(httpFailure(kind));
    store.savePhoto("blob:photo");
    await vi.waitFor(() => expect(lastToast()?.text).toMatch(/^No se pudo guardar la foto/));
    expect(store.file.value.product.photoUrl).toBe("blob:photo");
  });
});
