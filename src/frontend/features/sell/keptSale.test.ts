// The sale in progress survives a reload, «Actualizar» to a new version included (RF-GE-04, ADR-0041 §3), and
// Vender opens with the product another screen sent to it (RF-US-07); «Salir» forgets it (RNF-29).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accountMark } from "@domain/KeptForPerson/accountMark";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { personValue } from "@domain/KeptForPerson/personValue";
import { catalogReader, deviceRows } from "@domain/DeviceCatalog/deviceCatalog";
import { mockRows } from "@domain/DeviceCatalog/mocks/mockRows";
import { customers } from "@domain/mocks/customers";
import type { SaleLine } from "@shared/sell/types";
import { forgetKeptSale, keepSale, keptSale, type KeptSale } from "./keptSale";
import { loadSell } from "./loadSell";

const replaceState = vi.fn();
const openAt = (href: string): void => {
  vi.stubGlobal("window", { location: { href } });
  vi.stubGlobal("history", { state: null, replaceState });
};
const kept: KeptSale = {
  lines: [
    { productId: "p5", quantity: 2, markup: 300, manualPrice: null, supplierDiscount: null },
    { productId: "gone", quantity: 1, markup: 50, manualPrice: null, supplierDiscount: null },
  ],
  invoice: "A",
  customer: customers[0] ?? null,
  paymentId: "debit",
};

beforeEach(() => {
  const stored = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  });
  openAt("http://localhost/sell");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  deviceRows.value = mockRows;
});

// S6 UI-2: what the tab keeps is for the account the server said is in (personValue).
beforeEach(() => {
  whoIsIn.value = accountMark("usuario1@ejemplo.com");
});
afterEach(() => {
  whoIsIn.value = null;
});

describe("the sale kept on the device", () => {
  it("RF-GE-04: nothing kept yet, Vender opens with its own sale", async () => {
    expect(keptSale()).toBeNull();
    expect((await loadSell()).lines.value).toHaveLength(4);
  });

  it("RF-GE-04: every change is kept, until the screen closes", async () => {
    const store = await loadSell();
    const stop = keepSale(store);
    store.remove(store.lines.value[0] as SaleLine);
    store.setCustomer(customers[0] ?? null);
    store.choosePayment("debit");
    expect(keptSale()).toEqual({
      lines: store.lines.value,
      invoice: "A",
      customer: customers[0],
      paymentId: "debit",
    });
    stop();
    store.lines.value = [];
    expect(keptSale()?.lines).toHaveLength(3);
  });

  it("RF-GE-04: after a reload the kept sale comes back; a line of a product gone is dropped", async () => {
    personValue.write("ferrebress-sale", JSON.stringify(kept));
    const store = await loadSell();
    expect(store.lines.value).toEqual([kept.lines[0]]);
    expect([store.invoice.value, store.customer.value, store.paymentId.value]).toEqual([
      "A",
      customers[0],
      "debit",
    ]);
  });

  it("RNF-29: after «Salir», whoever signs in next in the tab gets a sale of their own", async () => {
    personValue.write("ferrebress-sale", JSON.stringify(kept));
    forgetKeptSale();
    expect(keptSale()).toBeNull();
    expect((await loadSell()).lines.value).toHaveLength(4);
  });

  it("S6 UI-2: a sale another account left in this tab never opens; nor before the server said who is in", async () => {
    personValue.write("ferrebress-sale", JSON.stringify(kept));
    whoIsIn.value = null;
    expect((await loadSell()).lines.value).toHaveLength(4);
    whoIsIn.value = accountMark("usuario2@ejemplo.com");
    expect((await loadSell()).lines.value).toHaveLength(4);
    whoIsIn.value = accountMark("usuario1@ejemplo.com");
    expect(keptSale()).toBeNull();
  });

  it("S6 UI-4: after «Salir» nothing more is kept, even while the screen is still up", async () => {
    const store = await loadSell();
    const stop = keepSale(store);
    forgetKeptSale();
    whoIsIn.value = null;
    store.lines.value = [];
    whoIsIn.value = accountMark("usuario1@ejemplo.com");
    expect(keptSale()).toBeNull();
    stop();
  });

  it("ADR-0029: on a page just opened, the device's catalog is read before placing the lines", async () => {
    personValue.write("ferrebress-sale", JSON.stringify(kept));
    deviceRows.value = [];
    // The account arrived and may read the catalog (app/session.ts).
    await catalogReader(true, false);
    expect((await loadSell()).lines.value).toEqual([kept.lines[0]]);
  });

  it("RF-US-07: the product sent with ?add= goes on top once, and the address loses it", async () => {
    openAt("http://localhost/sell?add=p1");
    const store = await loadSell();
    expect(store.lines.value[0]?.productId).toBe("p1");
    expect(replaceState).toHaveBeenCalledWith(null, "", new URL("http://localhost/sell"));
  });

  it("RF-US-07: a product the device does not know is not added", async () => {
    openAt("http://localhost/sell?add=nothing");
    expect((await loadSell()).lines.value).toHaveLength(4);
  });
});
