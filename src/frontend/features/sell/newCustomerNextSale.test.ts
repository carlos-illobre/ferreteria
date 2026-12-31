// CU-09 RF-VE-04: a new customer still being saved when the sale was charged and the next one began is not of the next one.
import { expect, it, vi } from "vitest";
import * as newApi from "@domain/NewCustomer/newCustomerApi";
import type { CustomerFields, CustomerSummary } from "@shared/customers/types";
import { loadedSell, productOf } from "./sellTestStore";

vi.mock("@domain/NewCustomer/mocks/newCustomerApi", { spy: true });

const fields: CustomerFields = {
  ...{ name: "Vidriería Norte", description: "", logoUrl: null },
  ...{ invoiceType: "A", cuit: "30-00000001-5", canUseAccount: true },
};

it("RF-VE-04: charged meanwhile, the next sale keeps no customer, its invoice and its means of payment", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const store = await loadedSell();
  const add = (): void => void store.addProduct(productOf(store, store.products.value[0]?.id ?? ""));
  if (!store.lines.value.length) add();
  let answer: (saved: CustomerSummary) => void = () => undefined;
  vi.mocked(newApi.saveCustomer).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const adding = store.addCustomer(fields, "account");
  await store.charge();
  expect(store.lines.value).toEqual([]);
  add();
  expect(store.lines.value.length).toBeGreaterThan(0);
  answer({
    ...fields,
    id: "new",
    initials: "VN",
    isBlocked: false,
    debt: 0,
    lastPurchase: "",
    daysWithoutPaying: null,
  } as CustomerSummary);
  await adding;
  expect([store.customer.value, store.invoice.value, store.paymentId.value]).toEqual([null, "B", "cash"]);
  vi.useRealTimers();
});

it("RF-VE-04: a product added while it is being saved does not make it another sale", async () => {
  const store = await loadedSell();
  store.lines.value = [];
  let answer: (saved: CustomerSummary) => void = () => undefined;
  vi.mocked(newApi.saveCustomer).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const adding = store.addCustomer(fields, "sale");
  store.addProduct(productOf(store, store.products.value[0]?.id ?? ""));
  answer({ ...fields, id: "new" } as CustomerSummary);
  await adding;
  expect(store.customer.value?.name).toBe("Vidriería Norte");
});
