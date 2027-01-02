// RF-VE-19, RF-VE-20: who sold, in the store of Ventas del día y caja: offered only when more than one person sold that day, the
// sales of one and their totals, and what the sale's window says.
import { describe, expect, it, vi } from "vitest";
import { expectedTotal, soldTotal } from "@shared/sales/cashTotals";
import type { DaySale } from "@shared/sales/types";
import { daySellers } from "./daySellers";
import { loaded, resetEachTest } from "./salesTestStore";
import { soldLabel } from "./soldLabel";
import { whoText } from "./whoText";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

const soldBy = (id: string | null, name = ""): DaySale =>
  ({ seller: id === null ? null : { id, name } }) as DaySale;
const pastDay = "2026-12-10";
const ids = (sales: DaySale[]): string[] => sales.map(({ id }) => id);

describe("RF-VE-20: who sold that day", () => {
  it("by name, each once", () => {
    const sales = [soldBy("2", "Zoe"), soldBy("1", "Álvaro"), soldBy("2", "Zoe"), soldBy(null)];
    expect(daySellers(sales).map(({ name }) => name)).toEqual(["Álvaro", "Zoe"]);
  });

  it("not with one, nor with none", () => {
    expect([daySellers([soldBy("1", "Ana"), soldBy(null)]), daySellers([soldBy(null)])]).toEqual([[], []]);
  });

  it("a voided sale is nobody's sale", () => {
    const voided = { ...soldBy("2", "Beto"), voidNote: "Se cargó dos veces" };
    expect(daySellers([soldBy("1", "Ana"), voided])).toEqual([]);
  });
});

describe("RF-VE-20: the sales of one person", () => {
  it("one person sold today: nobody to choose, and the total is the day's", async () => {
    const store = await loaded();
    expect([store.sellers.value, store.seller.value, soldLabel(store)]).toEqual([[], null, "Vendido hoy"]);
  });

  it("only theirs, with their total; the cash register stays everybody's", async () => {
    const store = await loaded();
    await store.showDay(pastDay);
    const all = store.day.value.sales;
    const cash = expectedTotal(store.day.value, 0);
    expect([store.sellers.value.length, soldLabel(store)]).toEqual([2, "Vendido"]);
    store.chooseSeller("u2");
    const own = all.filter(({ seller }) => seller?.id === "u2");
    expect(own.length).toBeGreaterThan(0);
    expect(ids(store.shown.value)).toEqual(ids(own));
    expect(soldTotal(store.sold.value)).toBe(own.reduce((sum, { total }) => sum + total, 0));
    expect([soldLabel(store), store.listKey.value]).toEqual(["Vendió Ana Prueba", `${pastDay}|all|u2`]);
    expect(expectedTotal(store.day.value, 0)).toBe(cash);
    store.chooseSeller(null);
    expect(ids(store.shown.value)).toEqual(ids(all));
  });

  it("with a payment filter: both; one that leaves them without sales goes back to «Todas»", async () => {
    const store = await loaded();
    await store.showDay(pastDay);
    store.filter.value = "digital";
    store.chooseSeller("u2");
    expect(store.filter.value).toBe("digital");
    expect(store.shown.value.every(({ seller }) => seller?.id === "u2")).toBe(true);
    store.chooseSeller(null);
    store.filter.value = "cash";
    store.chooseSeller("u2");
    expect([store.filter.value, store.shown.value.length > 0]).toEqual(["all", true]);
  });

  it("another day starts with everybody", async () => {
    const store = await loaded();
    await store.showDay(pastDay);
    store.chooseSeller("u2");
    await store.showDay("2026-12-09");
    expect(store.seller.value).toBeNull();
  });
});

describe("RF-VE-19: what the sale's window says", () => {
  it.each([
    [{ seller: { id: "1", name: "Ana Prueba" }, loadedBy: null }, "Vendió Ana Prueba"],
    [{ seller: null, loadedBy: "Ana Prueba" }, "Cargó Ana Prueba"],
    [{ seller: null, loadedBy: null }, null],
  ])("%o: %s", (sale, said) => expect(whoText(sale)).toBe(said));
});
