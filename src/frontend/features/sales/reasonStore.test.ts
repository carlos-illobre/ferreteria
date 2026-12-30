// The reason window of a void or a return in Ventas del día y caja (CU-10, RF-VE-08, RF-VE-07; ADR-0046 «Stores
// del frontend»): the reason, how much of each product comes back and what is sent.
import { describe, expect, it, vi } from "vitest";
import { besideButton } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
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
    const store = await loaded();
    store.layer.value = { kind: "void", saleId: "v6" };
    const sale = saleOf(store, "v6");
    const reason = inScreen(store, () => useReason("void", sale));
    vi.spyOn(store, "voidSale");
    expect(reason.problems).toEqual([]);
    reason.confirm();
    // Tapped twice, once.
    reason.confirm();
    await drawn();
    expect(store.voidSale).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ sale, reason: "se cobró mal", money: [] }),
    );
    expect(store.layer.value).toBeNull();
  });

  it("RF-VE-08: «Otro» goes as it was written; empty, it says so", async () => {
    const store = await loaded();
    const sale = saleOf(store, "v6");
    vi.spyOn(store, "voidSale");
    const last = rendersOf(store, "void", sale);
    last().setReason("Otro");
    await drawn();
    expect(besideButton(last().problems)).toBe("Falta el motivo.");
    last().setOther("Lo pidió el dueño");
    await drawn();
    last().confirm();
    await drawn();
    expect(store.voidSale).toHaveBeenCalledWith(
      expect.objectContaining({ sale, reason: "Lo pidió el dueño" }),
    );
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
    expect(reason.back).toEqual([0, 0]);
    expect(besideButton(reason.problems)).toBe("Falta elegir qué devuelve.");
  });

  it("RF-VE-08: the return sends the lines that come back, each with how much", async () => {
    const store = await loaded();
    vi.spyOn(store, "registerReturn");
    const last = rendersOf(store, "return", saleOf(store, "v8"));
    await drawn();
    last().confirm();
    await drawn();
    expect(store.registerReturn).toHaveBeenCalledWith(
      expect.objectContaining({ sale: saleOf(store, "v8"), reason: "se cobró mal" }),
      [{ lineId: "v8-0", quantity: 1 }],
    );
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
});
