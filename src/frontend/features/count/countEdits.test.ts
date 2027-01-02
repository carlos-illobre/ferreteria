// The rest of Inventario's store (CU-11, RF-IN-04, RF-IN-06, RF-IN-07, RF-IN-08, RF-VE-07, RF-VE-10, RNF-08): the
// keypad and the computer's keys, the product's place, a write-off and a code read.
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { h, type ComponentChildren } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { toastList, type ToastItem } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as editsApi from "@domain/ProductEdits/productEditsApi";
import { CountContext, type CountStore } from "./CountContext";
import { found, loaded, productOf, type } from "./countTestStore";
import { minText } from "./components/minText";
import { ERASE } from "./typeKey";
import { useCount } from "./useCount";

vi.mock("./mocks/api", { spy: true });
vi.mock("@domain/ProductEdits/mocks/productEditsApi", { spy: true });

const provided = (store: CountStore) => (inner: ComponentChildren) =>
  h(CountContext.Provider, { value: store }, inner);

const writeOff = { productId: "p1", quantity: 2, reason: "Rota" };

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
});

describe("the keypad (RF-IN-04, RF-VE-07)", () => {
  it("RF-IN-04: up to six digits; the erase key takes the last one; a unit has no comma", async () => {
    const store = await loaded();
    type(store, ["1", "2", "3", "4", "5", "6", "7", ","]);
    expect(store.typed.value).toBe("123456");
    type(store, [ERASE, ERASE]);
    expect([store.typed.value, store.quantity.value, store.step.value]).toEqual(["1234", 1234, null]);
  });

  it("RF-VE-07: what is sold by the metre takes one comma, «0,» alone, and its step", async () => {
    const store = await loaded();
    store.open(found(store, "p7"));
    type(store, [",", "5", ","]);
    expect([store.typed.value, store.quantity.value, store.step.value]).toEqual(["0,5", 0.5, 0.5]);
  });

  it("RF-VE-07, ADR-0029 §1: a product with its own step is counted by it, not by its unit's", async () => {
    const store = await loaded();
    store.products.value = store.products.value.map((product) =>
      product.id === "p7" ? { ...product, saleStep: 0.25 } : product,
    );
    store.open(found(store, "p7"));
    expect(store.step.value).toBe(0.25);
  });

  it("CU-11: opening another product counts it from zero", async () => {
    const store = await loaded();
    type(store, ["9"]);
    store.open(found(store, "p5"));
    expect([store.product.value?.id, store.typed.value]).toEqual(["p5", ""]);
  });
});

describe("the product's place, a write-off and a code (CU-11)", () => {
  it("RF-IN-06, RF-IN-07: where it is and its minimum, as the count says it, saved", async () => {
    const store = await loaded();
    const tape = found(store, "p2");
    expect(minText(tape, store.places.value["p2"])).toBe("Sin mínimo");
    store.savePlace("p2", { location: "Pasillo 1", minStock: 2.5 });
    expect(minText(tape, store.places.value["p2"])).toBe("Mínimo 2,5 un.");
    expect(editsApi.saveStockPlace).toHaveBeenCalledWith(
      "p2",
      { location: "Pasillo 1", minStock: 2.5 },
      null,
    );
  });

  it("RF-GE-02: a place not saved stays on screen, in a notice with «Reintentar»", async () => {
    const store = await loaded();
    vi.mocked(editsApi.saveStockPlace).mockRejectedValueOnce(httpFailure("offline"));
    store.savePlace("p2", { location: "Pasillo 1", minStock: null });
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo guardar la ubicación y el mínimo"));
    expect(store.places.value["p2"]).toEqual({ location: "Pasillo 1", minStock: null });
  });

  it("RF-IN-08: a write-off takes the units out at once and is sent 5 s later", async () => {
    vi.useFakeTimers();
    const store = await loaded();
    store.writeOff(writeOff);
    expect([productOf(store, "p1")?.stock, lastToast()?.text]).toEqual([5, "Se dio de baja 2 un. · Rota"]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(editsApi.saveWriteOff).toHaveBeenCalledWith({ ...writeOff, unit: null }, expect.any(String));
  });

  it("RNF-08: «Deshacer» puts the units back and nothing is sent", async () => {
    vi.useFakeTimers();
    const store = await loaded();
    const undo = (): void => (lastToast() as ToastItem).onUndo?.();
    store.writeOff(writeOff);
    undo();
    store.writeOff({ productId: "nope", quantity: 1, reason: "Rota" });
    expect([productOf(store, "p1")?.stock, lastToast()?.text]).toEqual([7, "Se dio de baja 1 un. · Rota"]);
    undo();
    await vi.advanceTimersByTimeAsync(5000);
    expect(editsApi.saveWriteOff).not.toHaveBeenCalled();
  });

  it("RF-VE-10, RF-IN-11: a code read and a photo stay with the product and are saved", async () => {
    const store = await loaded();
    store.saveBarcode("p2", "7790000000017");
    store.savePhoto("p2", "blob:photo");
    expect(productOf(store, "p2")).toMatchObject({ barcode: "7790000000017", photoUrl: "blob:photo" });
    expect(editsApi.saveBarcode).toHaveBeenCalledWith("p2", "7790000000017");
    await vi.waitFor(() => expect(editsApi.savePhoto).toHaveBeenCalledWith("p2", expect.any(Blob)));
  });

  it("CU-11: every piece of the screen reads the same store", async () => {
    const store = await loaded();
    expect(runHook(useCount, provided(store))).toBe(store);
  });
});
