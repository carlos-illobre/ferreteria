// RF-VE-18, CU-11: with Inventario open, a product starts to be sold by another unit: its minimum and what was counted are asked again.
import { afterEach, expect, it, vi } from "vitest";
import { unitPatch } from "@shared/sell/unitPatch";
import * as api from "./api";
import { loaded } from "./countTestStore";
import { followCountUnits } from "./followCountUnits";

vi.mock("./mocks/api", { spy: true });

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
