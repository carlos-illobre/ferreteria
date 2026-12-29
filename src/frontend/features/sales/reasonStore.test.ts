// The reason window of a void or a return in Ventas del día y caja (CU-10, RF-VE-08, RF-VE-07; ADR-0046 «Stores
// del frontend»): the reason, how much of each product comes back and what is sent.
import { describe, expect, it, vi } from "vitest";
import { getAccountPaid } from "./mocks/api";
import type { DaySale } from "@shared/sales/types";
import type { ReasonKind } from "./createSales";
import type { SalesStore } from "./SalesContext";
import { inScreen, loaded, resetEachTest } from "./salesTestStore";
import { useReason, type Reason } from "./useReason";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

const saleOf = (store: SalesStore, id: string): DaySale =>
  store.day.value.sales.find((sale) => sale.id === id) as DaySale;

const reasonOf = async (kind: ReasonKind, saleId: string) => {
  const store = await loaded();
  const sale = saleOf(store, saleId);
  return { store, sale, reason: inScreen(store, () => useReason(kind, sale)) };
};

// Every render of the window's state: a change shows in the next one.
const rendersOf = (store: SalesStore, kind: ReasonKind, sale: DaySale): (() => Reason) => {
  const renders: Reason[] = [];
  inScreen(store, () => {
    const reason = useReason(kind, sale);
    renders.push(reason);
    return reason;
  });
  return () => renders.at(-1) as Reason;
};

// Preact draws the change in a microtask.
const drawn = async (): Promise<void> => {
  await vi.advanceTimersByTimeAsync(0);
};

describe("the reason window (RF-VE-08)", () => {
  it("RF-VE-08: a void with a chip's reason goes in lowercase", async () => {
    const { store, sale, reason } = await reasonOf("void", "v6");
    vi.spyOn(store, "voidSale");
    expect(reason.isReady).toBe(true);
    reason.confirm();
    expect(store.voidSale).toHaveBeenCalledWith(sale, "se cobró mal", []);
    expect(store.layer.value).toBeNull();
  });

  it("RF-VE-08: «Otro» goes as it was written; empty, it is not ready", async () => {
    const store = await loaded();
    const sale = saleOf(store, "v6");
    vi.spyOn(store, "voidSale");
    const last = rendersOf(store, "void", sale);
    last().setReason("Otro");
    await drawn();
    expect(last().isReady).toBe(false);
    last().setOther("Lo pidió el dueño");
    await drawn();
    last().confirm();
    expect(store.voidSale).toHaveBeenCalledWith(sale, "Lo pidió el dueño", []);
  });

  it("RF-VE-08: a return offers one product whole; of several, one unit of the first", async () => {
    expect((await reasonOf("return", "v6")).reason.back).toEqual([10]);
    expect((await reasonOf("return", "v8")).reason.back).toEqual([1, 0]);
  });

  it("RF-VE-08: a product already given back whole is not offered", async () => {
    const store = await loaded();
    const sale = saleOf(store, "v8");
    const kept = { ...sale, items: sale.items.map((item) => ({ ...item, quantity: 0 })) };
    const reason = inScreen(store, () => useReason("return", kept));
    expect([reason.back, reason.isReady]).toEqual([[0, 0], false]);
  });

  it("RF-VE-08: the return sends the lines that come back, each with how much", async () => {
    const store = await loaded();
    vi.spyOn(store, "registerReturn");
    const last = rendersOf(store, "return", saleOf(store, "v8"));
    await drawn();
    last().confirm();
    expect(store.registerReturn).toHaveBeenCalledWith({
      saleId: "v8",
      reason: "se cobró mal",
      lines: [{ lineId: "v8-0", quantity: 1 }],
    });
  });

  it("RF-VE-07: each product moves by its unit's step, up to what the customer has", async () => {
    const store = await loaded();
    const last = rendersOf(store, "return", saleOf(store, "v8"));
    last().step(0, 1);
    await drawn();
    last().step(1, 1);
    await drawn();
    expect(last().back).toEqual([1.5, 1]);
  });

  // The sample purchase: $ 30.000 in cash, then $ 20.000 by Mercado Pago; the cable counts $ 3.200 a metre, the glue
  // $ 7.000 each.
  it("RF-VE-08: voiding a purchase on account says what to give back and by which means, once it is known", async () => {
    const store = await loaded();
    const last = rendersOf(store, "void", saleOf(store, "v8"));
    expect([last().isReady, last().money.isLoading]).toEqual([false, true]);
    await drawn();
    expect(last().isReady).toBe(true);
    expect(last().money.text).toBe(
      "Hay que devolverle $ 30.000 en efectivo y $ 20.000 por Mercado Pago, de lo que ya pagó de esta compra.",
    );
    last().confirm();
    expect(saleOf(store, "v8").voidNote).toBe(
      "Anulada a las 19:05. Motivo: «se cobró mal». Se devolvieron $ 30.000 en efectivo y $ 20.000 por Mercado Pago.",
    );
  });

  it("RF-VE-08: a return says what is given back as the products are picked; with none, nothing", async () => {
    vi.mocked(getAccountPaid).mockResolvedValueOnce({
      payments: [{ paymentId: "p1", method: "transfer", amount: 100_000 }],
      worth: { "v8-0": 3200, "v8-1": 7000 },
    });
    const store = await loaded();
    const last = rendersOf(store, "return", saleOf(store, "v8"));
    await drawn();
    expect(last().money.text).toBe(
      "No hay que devolverle plata: lo que ya pagó cuenta para lo que se queda.",
    );
    last().step(1, 1);
    await drawn();
    // It keeps 24 m and 3: $ 97.800.
    expect(last().money.text).toBe(
      "Hay que devolverle $ 2.200 por transferencia, de lo que ya pagó de esta compra.",
    );
    last().step(1, -1);
    await drawn();
    last().step(0, -1);
    await drawn();
    last().step(0, -1);
    await drawn();
    expect([last().back, last().money.text]).toEqual([[0, 0], null]);
  });

  it("RF-VE-08: of a purchase on account nobody paid, there is nothing to give back", async () => {
    vi.mocked(getAccountPaid).mockResolvedValueOnce({ payments: [], worth: {} });
    const store = await loaded();
    const last = rendersOf(store, "void", saleOf(store, "v8"));
    await drawn();
    expect(last()).toMatchObject({ isReady: true, money: { text: null, parts: [] } });
  });
});
