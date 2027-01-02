// RF-VE-18, CU-07, CU-08, RNF-08: what a product is sold by, chosen from its own page: the minimum goes with it.
import { afterEach, expect, it, vi } from "vitest";
import * as editsApi from "@domain/ProductEdits/productEditsApi";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { deviceRows } from "@domain/DeviceCatalog/deviceCatalog";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { ProductFile } from "@shared/catalog/types";
import * as api from "./api";
import { createProductRecord } from "./createProductRecord";
import { productRecordActions } from "./productRecordActions";

vi.mock("@domain/ProductEdits/mocks/productEditsApi", { spy: true });

const rows = deviceRows.value;

afterEach(() => {
  deviceRows.value = rows;
  vi.clearAllMocks();
  toastList.value = [];
});

it.each([
  ["with a minimum", 2, 50],
  ["without one", null, null],
])("RF-VE-18: %s, in the new unit, and «Deshacer»", async (_what, minStock, inKilos) => {
  const data = await api.getProductData("p3");
  if (!data) throw new Error("No mock product p3");
  const store = createProductRecord({ ...data, file: { ...data.file, minStock } });
  const actions = productRecordActions(store);
  actions.chooseUnit({ unit: "kg", content: 25 });
  await vi.waitFor(() => expect(store.file.value.product.unit).toBe("kg"));
  expect(store.file.value).toMatchObject({ minStock: inKilos, product: { content: 25 } });
  lastToast()?.onUndo?.();
  await vi.waitFor(() => expect(store.file.value.product.unit).toBeNull());
  expect(store.file.value.minStock).toBe(minStock);
  expect(editsApi.saveSaleUnit).toHaveBeenLastCalledWith("p3", { unit: null, content: null });
});

const loaded = async (file: Partial<ProductFile> = {}) => {
  const data = await api.getProductData("p3");
  if (!data) throw new Error("No mock product p3");
  const store = createProductRecord({ ...data, file: { ...data.file, ...file } });
  return { store, actions: productRecordActions(store) };
};
const onDevice = () => deviceRows.value.find(({ id }) => id === "p3");

it("RF-VE-18: the device's catalog has it at once, so «Agregar a la venta» adds 1 kg; and «Deshacer»", async () => {
  const { actions } = await loaded();
  const price = Number(onDevice()?.listPrice);
  actions.chooseUnit({ unit: "kg", content: 25 });
  await vi.waitFor(() => expect(onDevice()).toMatchObject({ unit: "kg", content: 25, stock: 75 }));
  expect(onDevice()?.listPrice).toBe(price / 25);
  lastToast()?.onUndo?.();
  await vi.waitFor(() => expect(onDevice()).toMatchObject({ unit: null, listPrice: price, stock: 3 }));
});

it("RNF-08: «Deshacer» brings the stock and the minimum there were, to the thousandth", async () => {
  const { store, actions } = await loaded({ minStock: 0.1 });
  const { product } = store.file.value;
  store.file.value = { ...store.file.value, product: { ...product, unit: "kg", content: 3, stock: 100 } };
  actions.chooseUnit({ unit: null, content: null });
  await vi.waitFor(() =>
    expect(store.file.value).toMatchObject({ minStock: 0.033, product: { stock: 33.333 } }),
  );
  lastToast()?.onUndo?.();
  await vi.waitFor(() => expect(store.file.value).toMatchObject({ minStock: 0.1, product: { stock: 100 } }));
  // Changed meanwhile, what there is now is converted.
  actions.chooseUnit({ unit: null, content: null });
  await vi.waitFor(() => expect(store.file.value.product.unit).toBeNull());
  store.file.value = {
    ...store.file.value,
    minStock: 2,
    product: { ...store.file.value.product, stock: 10 },
  };
  lastToast()?.onUndo?.();
  await vi.waitFor(() => expect(store.file.value).toMatchObject({ minStock: 6, product: { stock: 30 } }));
});

it("RF-VE-18: what it brings was wrong: the stock and the minimum are corrected, and «Deshacer» too", async () => {
  const { store, actions } = await loaded({ minStock: 1 });
  const { product } = store.file.value;
  store.file.value = { ...store.file.value, product: { ...product, unit: "kg", content: 1, stock: 4 } };
  actions.chooseUnit({ unit: "kg", content: 25, isCorrection: true });
  await vi.waitFor(() => expect(store.file.value).toMatchObject({ minStock: 25, product: { stock: 100 } }));
  lastToast()?.onUndo?.();
  await vi.waitFor(() => expect(store.file.value).toMatchObject({ minStock: 1, product: { stock: 4 } }));
  expect(editsApi.saveSaleUnit).toHaveBeenLastCalledWith("p3", {
    ...{ unit: "kg", content: 1, isCorrection: true },
  });
});
