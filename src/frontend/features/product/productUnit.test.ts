// RF-VE-18, CU-07, CU-08, RNF-08: what a product is sold by, chosen from its own page: the minimum goes with it.
import { afterEach, expect, it, vi } from "vitest";
import * as editsApi from "@domain/ProductEdits/productEditsApi";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { createProductRecord } from "./createProductRecord";
import { productRecordActions } from "./productRecordActions";

vi.mock("@domain/ProductEdits/mocks/productEditsApi", { spy: true });

afterEach(() => {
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
