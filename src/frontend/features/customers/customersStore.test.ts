// The store of Clientes (CU-14, RF-CC-01, RF-CC-02, RF-CC-07; ADR-0046 «Stores del frontend»): search and filter,
// the summary of who owes, add a customer with «Deshacer», and what fails to save.
import { h } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as newApi from "@domain/NewCustomer/newCustomerApi";
import { httpFailure } from "@lib/http/httpFailure";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { CustomerFields } from "@shared/customers/types";
import * as api from "./api";
import { createCustomers } from "./createCustomers";
import { CustomersContext, type CustomersStore } from "./CustomersContext";
import { customersActions } from "./customersActions";
import { failures, keysOf, retried } from "./accountTestStore";
import { collectedBars, debtSummary } from "./debtSummary";
import { useCustomers } from "./useCustomers";

vi.mock("./mocks/api", { spy: true });
vi.mock("@domain/NewCustomer/mocks/newCustomerApi", { spy: true });

const loaded = async (): Promise<CustomersStore> => {
  const store = createCustomers(await api.getCustomersData());
  return { ...store, ...customersActions(store) };
};
const names = (store: CustomersStore): string[] => store.shown.value.map(({ name }) => name);
const glass: CustomerFields = {
  name: "Vidriería Norte",
  description: "",
  logoUrl: null,
  invoiceType: "B",
  cuit: null,
  canUseAccount: true,
};

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("finding a customer", () => {
  it("RF-CC-02: by name, accents and case aside", async () => {
    const store = await loaded();
    store.search("plomeria");
    expect(names(store)).toEqual(["Plomería Ruiz"]);
    store.search("");
  });

  it("RF-CC-07: those who owe, and the blocked", async () => {
    const store = await loaded();
    store.pickFilter("blocked");
    expect(names(store)).toEqual(["Vecino de la esquina"]);
    store.pickFilter("debt");
    expect(names(store)).not.toContain("Herrería Hermanos Gómez");
    expect(names(store)).toContain("Vecino de la esquina");
    store.pickFilter("all");
  });

  it("CU-14: back from a customer, the search is as it was left", async () => {
    (await loaded()).search("ruiz");
    expect((await loaded()).query.value).toBe("ruiz");
    (await loaded()).search("");
  });

  it("CU-14: every piece of Clientes reads the same store", async () => {
    const store = await loaded();
    expect(runHook(useCustomers, (inner) => h(CustomersContext.Provider, { value: store }, inner))).toBe(
      store,
    );
  });
});

describe("the summary of the debt (RF-CC-04)", () => {
  it("RF-CC-04: the total, how many owe, the four who owe the most and the blocked who owe", async () => {
    const { customers } = await api.getCustomersData();
    const summary = debtSummary(customers);
    const owing = customers.filter(({ debt }) => debt > 0);
    expect([summary.debtors, summary.top.length, summary.overdue.map(({ name }) => name)]).toEqual([
      owing.length,
      4,
      ["Vecino de la esquina"],
    ]);
    expect(summary.top[0]?.debt).toBe(Math.max(...owing.map(({ debt }) => debt)));
    expect(summary.total).toBe(owing.reduce((sum, { debt }) => sum + debt, 0));
  });

  it("RF-CC-03: the bars reach the next power of ten of the best month, this month marked", () => {
    expect(
      collectedBars([
        { month: "Nov", amount: 740000 },
        { month: "Dic", amount: 300000 },
      ]),
    ).toEqual([
      { label: "Nov", value: 74, state: undefined },
      { label: "Dic", value: 30, state: "today" },
    ]);
    expect(collectedBars([{ month: "Dic", amount: 0 }])[0]?.value).toBe(0);
    // RF-VE-08: a month that gave back more than it collected.
    expect(collectedBars([{ month: "Dic", amount: -500 }])[0]?.value).toBe(0);
  });
});

describe("adding a customer (RF-CC-01)", () => {
  it("RF-CC-01: once saved it comes in first, with the search and the filter cleared", async () => {
    const store = await loaded();
    store.search("zzz");
    store.pickFilter("blocked");
    await store.add(glass);
    expect(names(store)[0]).toBe("Vidriería Norte");
    expect(lastToast()?.text).toBe("Se cargó el cliente");
    expect(newApi.saveCustomer).toHaveBeenCalledExactlyOnceWith(glass, expect.any(String));
  });

  it("RNF-08: «Deshacer» takes the new customer away", async () => {
    const store = await loaded();
    await store.add(glass);
    const { id } = store.customers.value[0] ?? { id: "" };
    lastToast()?.onUndo?.();
    expect(store.customers.value.map((each) => each.id)).not.toContain(id);
    expect(newApi.deleteCustomer).toHaveBeenCalledExactlyOnceWith(id, expect.any(String));
  });

  it.each(failures)(
    "RF-GE-05: not saved (%s), the notice keeps it and «Reintentar» saves it",
    async (kind) => {
      const store = await loaded();
      const before = store.customers.value.length;
      vi.mocked(newApi.saveCustomer).mockRejectedValueOnce(httpFailure(kind));
      await store.add({ ...glass, name: "Vidriería Sur" });
      expect([store.customers.value.length, lastToast()?.text]).toEqual([
        before,
        "No se pudo guardar «Vidriería Sur»",
      ]);
      await retried();
      expect([names(store)[0], keysOf(vi.mocked(newApi.saveCustomer).mock.calls).size]).toEqual([
        "Vidriería Sur",
        1,
      ]);
      expect(toastList.value.some(({ onUndo }) => onUndo)).toBe(false);
    },
  );

  it("RF-GE-05: «Deshacer» that fails says so, and «Reintentar» takes it away", async () => {
    const store = await loaded();
    await store.add(glass);
    vi.mocked(newApi.deleteCustomer).mockRejectedValueOnce(httpFailure("offline"));
    lastToast()?.onUndo?.();
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo sacar el cliente nuevo"));
    await retried();
    expect(newApi.deleteCustomer).toHaveBeenCalledTimes(2);
  });
});
