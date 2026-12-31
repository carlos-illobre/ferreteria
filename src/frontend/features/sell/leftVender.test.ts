// CU-09 RF-VE-04: a new customer saved after the person left Vender is not said to be in the sale, for it is not.
import { afterEach, expect, it, vi } from "vitest";
import * as newApi from "@domain/NewCustomer/newCustomerApi";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import type { CustomerFields, CustomerSummary } from "@shared/customers/types";
import { keepSale, keptSale } from "./keptSale";
import { loadedSell, productOf } from "./sellTestStore";

vi.mock("@domain/NewCustomer/mocks/newCustomerApi", { spy: true });

const fields: CustomerFields = {
  ...{ name: "Vidriería Norte", description: "", logoUrl: null },
  ...{ invoiceType: "A", cuit: "30-00000001-5", canUseAccount: true },
};

// This tab's memory.
const stubSession = (): void => {
  const kept = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  });
};

afterEach(() => vi.unstubAllGlobals());

it("RF-VE-04: saved once Vender was left, it is not in the sale that opens again, nor said to be", async () => {
  stubSession();
  whoIsIn.value = "somebody";
  const store = await loadedSell();
  const leave = keepSale(store);
  store.addProduct(productOf(store, String(store.products.value[0]?.id)));
  let answer: (saved: CustomerSummary) => void = () => undefined;
  vi.mocked(newApi.saveCustomer).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const adding = store.addCustomer(fields, "sale");
  leave();
  answer({ ...fields, id: "new" } as CustomerSummary);
  await adding;
  const again = await loadedSell(keptSale());
  expect(again.lines.value.length).toBeGreaterThan(0);
  expect([again.customer.value, lastToast()?.text]).toEqual([
    null,
    "Se cargó «Vidriería Norte»: ya se puede elegir",
  ]);
});
