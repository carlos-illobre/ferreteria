// RF-VE-18, CU-11: with Inventario open, a product starts to be sold by another unit: its minimum and what was counted are asked again.
import { afterEach, expect, it, vi } from "vitest";
import { unitPatch } from "@shared/sell/unitPatch";
import * as editsApi from "@domain/ProductEdits/productEditsApi";
import { placeNow } from "@shared/catalog/placeNow";
import * as api from "./api";
import { minText } from "./components/minText";
import { found, loaded } from "./countTestStore";
import { followCountUnits } from "./followCountUnits";

vi.mock("./mocks/api", { spy: true });
vi.mock("@domain/ProductEdits/mocks/productEditsApi", { spy: true });

afterEach(() => void vi.clearAllMocks());

it("RF-VE-18: asked again once, with what changed; without an answer, what there was stays", async () => {
  const store = await loaded();
  const before = await api.getCountData();
  const stop = followCountUnits(store);
  vi.mocked(api.getCountData).mockClear();
  const change = (content: number): void => {
    store.products.value = store.products.value.map((product) =>
      product.id === "p1" ? { ...product, ...unitPatch(product, { unit: "kg", content }) } : product,
    );
  };
  const places = { p1: { location: null, minStock: 50 } };
  vi.mocked(api.getCountData).mockResolvedValueOnce({ ...before, places });
  change(25);
  await vi.waitFor(() => expect(store.places.value).toEqual(places));
  store.products.value = [...store.products.value];
  expect(api.getCountData).toHaveBeenCalledOnce();
  vi.mocked(api.getCountData).mockRejectedValueOnce(new Error("offline"));
  change(30);
  await Promise.resolve();
  expect(store.places.value).toEqual(places);
  stop();
});

it("RF-IN-07 RF-IN-08: one that is not on the device any more, as units", async () => {
  const store = await loaded();
  store.savePlace("gone", { location: null, minStock: 1 });
  expect(store.places.value["gone"]).toEqual({ location: null, minStock: 1 });
});

it("RF-VE-18 RF-IN-07: a minimum saved by a window opened before the change goes in the unit it showed", async () => {
  const store = await loaded();
  store.places.value = { p1: { location: null, minStock: 4 } };
  store.products.value = store.products.value.map((product) =>
    product.id === "p1" ? { ...product, ...unitPatch(product, { unit: "kg", content: 25 }) } : product,
  );
  const product = found(store, "p1");
  expect(minText(product, store.places.value["p1"])).toBe("Mínimo 100 kg");
  store.savePlace("p1", { location: null, minStock: 5 });
  expect(editsApi.saveStockPlace).toHaveBeenLastCalledWith("p1", { location: null, minStock: 5 }, null);
  const inKilos = { location: null, minStock: 50, unit: "kg" as const, content: 25 };
  expect(placeNow(store.places.value["p1"], product)).toEqual({ ...inKilos, minStock: 125 });
  store.savePlace("p1", inKilos);
  expect(editsApi.saveStockPlace).toHaveBeenLastCalledWith("p1", { location: null, minStock: 50 }, "kg");
  expect(minText(product, store.places.value["p1"])).toBe("Mínimo 50 kg");
});
