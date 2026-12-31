// CU-09 RF-VE-04 RF-CC-01: a new customer loaded from the sale in progress.
import { afterEach, describe, expect, it, vi } from "vitest";
import * as newApi from "@domain/NewCustomer/newCustomerApi";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { CustomerFields } from "@shared/customers/types";
import { loadedSell, productOf } from "./sellTestStore";

vi.mock("@domain/NewCustomer/mocks/newCustomerApi", { spy: true });

const glass: CustomerFields = {
  ...{ name: "Vidriería Norte", description: "", logoUrl: null },
  ...{ invoiceType: "A", cuit: "30-00000001-5", canUseAccount: true },
};

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("a new customer from Vender", () => {
  it("RF-VE-04: once saved it is chosen, with its invoice, and the sale stays as it was", async () => {
    const store = await loadedSell();
    const lines = store.lines.value;
    await store.addCustomer(glass, "sale");
    expect(store.customer.value).toMatchObject({ name: "Vidriería Norte", debt: null });
    expect([store.invoice.value, store.paymentId.value]).toEqual(["A", "cash"]);
    expect(store.lines.value).toBe(lines);
    expect(store.data.customers[0]?.name).toBe("Vidriería Norte");
    expect(lastToast()?.text).toBe("Se cargó «Vidriería Norte» y quedó en la venta");
  });

  it("RF-VE-04: loaded to sell on account, the sale goes on account; one that cannot, stays as it was", async () => {
    const store = await loadedSell();
    await store.addCustomer({ ...glass, canUseAccount: false }, "account");
    expect(store.paymentId.value).toBe("cash");
    store.setCustomer(null);
    await store.addCustomer(glass, "account");
    expect(store.paymentId.value).toBe("account");
  });

  it("RF-GE-02: not saved, «Reintentar» saves it and does not touch the sale there is then", async () => {
    const store = await loadedSell();
    vi.mocked(newApi.saveCustomer).mockRejectedValueOnce(httpFailure("offline"));
    await store.addCustomer(glass, "sale");
    expect([store.customer.value, lastToast()?.text]).toEqual([null, "No se pudo guardar «Vidriería Norte»"]);
    await lastToast()?.failure?.onRetry();
    expect(store.customer.value).toBeNull();
    expect(store.data.customers[0]?.name).toBe("Vidriería Norte");
    expect(newApi.saveCustomer).toHaveBeenCalledTimes(2);
  });

  it("RF-VE-04: charged, or somebody else chosen, while it was being saved: it is only there to be chosen", async () => {
    const store = await loadedSell();
    if (!store.lines.value.length) store.addProduct(productOf(store, store.products.value[0]?.id ?? ""));
    const charged = store.addCustomer(glass, "sale");
    store.lines.value = [];
    await charged;
    expect(store.customer.value).toBeNull();
    const other = store.data.customers.at(-1) ?? null;
    const late = store.addCustomer(glass, "sale");
    store.setCustomer(other);
    await late;
    expect(store.customer.value).toBe(other);
  });
});
