// The store of Ventas del día y caja (CU-10; ADR-0046 «Stores del frontend»): the day and its filters, another
// day, voids and returns sent once «Deshacer» goes by, and what fails to send (RF-GE-05).
import { describe, expect, it, vi } from "vitest";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import type { DaySale, PaidPart } from "@shared/sales/types";
import * as api from "./api";
import { createSales } from "./createSales";
import { methodPlace } from "./methodPlace";
import type { VoidWanted } from "./saleBackActions";
import { saleFilters } from "./saleFilters";
import { saleReasons } from "./saleReasons";
import { failures, inScreen, loaded, resetEachTest, sent } from "./salesTestStore";
import { useSales } from "./useSales";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

const saleOf = (sales: DaySale[], id: string): DaySale => sales.find((sale) => sale.id === id) as DaySale;

const wantedOf = (sale: DaySale, reason = "x", money: PaidPart[] = []): VoidWanted => ({
  ...{ sale, reason, money },
  picked: { reason: "Se cobró mal", other: "", back: sale.items.map(() => 1), isMoneyBack: "" },
  isMoneyBack: null,
});

describe("the day", () => {
  it.each([
    ["all", 9],
    ["cash", 3],
    ["digital", 4],
    ["account", 1],
    ["void", 1],
  ] as const)("RF-VE-12: «%s» shows %i sales", async (filter, count) => {
    const store = await loaded();
    store.filter.value = filter;
    expect([store.shown.value.length, store.listKey.value]).toEqual([count, `2026-12-11|${filter}`]);
  });

  it("RF-VE-12 RF-VE-08: the filters by payment method, the voided apart; the reasons offered; where a difference was", () => {
    expect(saleFilters.map(({ label }) => label)).toEqual([
      "Todas",
      "Efectivo",
      "Digitales",
      "A cuenta",
      "Anuladas",
    ]);
    expect(saleReasons).toEqual(["Se cobró mal", "Se arrepintió", "Vino fallado", "Otro"]);
    expect(methodPlace.cash).toBe("en efectivo");
  });

  it("RF-GE-08: the screen's data says how much of the month's AI cap is used", async () => {
    createSales({ ...(await api.getSalesData()), spend: "near" });
    expect(aiSpend.value).toBe("near");
  });

  it("CU-10: every piece of the screen reads the same store", async () => {
    const store = await loaded();
    expect(inScreen(store, useSales)).toBe(store);
  });
});

describe("another day (RF-VE-12)", () => {
  it("RF-VE-12: its sales and cash register, from all of them", async () => {
    const store = await loaded();
    store.filter.value = "void";
    await store.showDay("2026-12-09");
    expect([store.day.value.pastLabel, store.filter.value]).toEqual(["Miércoles 09/12", "all"]);
  });

  it("RF-GE-01: not loaded, the day stays and «Reintentar» loads it", async () => {
    const store = await loaded();
    vi.mocked(api.getSalesDay).mockRejectedValueOnce(httpFailure("offline"));
    await store.showDay("2026-12-09");
    expect([store.day.value.pastLabel, lastToast()?.text]).toEqual([null, "No se pudo cargar ese día"]);
    expect(await lastToast()?.failure?.onRetry()).toBe(true);
    expect(store.day.value.pastLabel).toBe("Miércoles 09/12");
  });
});

describe("voiding a sale (RF-VE-08)", () => {
  it("RF-VE-08: shown voided at once; sent 5 s later and the server's answer kept", async () => {
    const store = await loaded();
    const sale = saleOf(store.day.value.sales, "v6");
    store.voidSale(wantedOf(sale, "se cobró mal"));
    expect(saleOf(store.day.value.sales, "v6").voidNote).toBe("Anulada a las 19:05. Motivo: «se cobró mal».");
    expect(lastToast()?.text).toBe("Se anuló la venta de las 16:58");
    vi.mocked(api.saveVoid).mockResolvedValueOnce({ ...sale, voidNote: "Anulada a las 19:06. Motivo: «x»." });
    await sent();
    expect(api.saveVoid).toHaveBeenCalledExactlyOnceWith(
      { saleId: "v6", reason: "se cobró mal", moneyBack: [], isMoneyBack: null },
      expect.any(String),
    );
    expect(saleOf(store.day.value.sales, "v6").voidNote).toBe("Anulada a las 19:06. Motivo: «x».");
  });

  it("RF-VE-09: one of another day keeps its money in that day's cash, and says when it was voided", async () => {
    const store = await loaded();
    await store.showDay("2026-12-09");
    store.voidSale(wantedOf(saleOf(store.day.value.sales, "v6")));
    expect(saleOf(store.day.value.sales, "v6")).toMatchObject({
      voidNote: "Anulada el 11/12 a las 19:05. Motivo: «x».",
      inCash: 70_000,
    });
  });

  it("RNF-08: «Deshacer» puts it back and nothing is sent", async () => {
    const store = await loaded();
    store.voidSale(wantedOf(saleOf(store.day.value.sales, "v1")));
    expect(lastToast()?.text).toBe("Se anuló la venta en papel");
    lastToast()?.onUndo?.();
    await sent();
    expect([saleOf(store.day.value.sales, "v1").voidNote, vi.mocked(api.saveVoid).mock.calls]).toEqual([
      null,
      [],
    ]);
  });

  it.each(failures)("RF-GE-05: not sent (%s), it stays voided and «Reintentar» sends it", async (kind) => {
    const store = await loaded();
    vi.mocked(api.saveVoid).mockRejectedValueOnce(httpFailure(kind));
    store.voidSale(wantedOf(saleOf(store.day.value.sales, "v6")));
    await sent();
    expect(lastToast()?.text).toBe("No se pudo anular la venta de las 16:58");
    expect(saleOf(store.day.value.sales, "v6").voidNote).not.toBeNull();
    await lastToast()?.failure?.onRetry();
    expect(api.saveVoid).toHaveBeenCalledTimes(2);
  });
});

describe("returning products (RF-VE-08)", () => {
  const lines = [{ lineId: "v8-0", quantity: 5 }];

  it("RF-VE-08: sent 5 s later; the sale then says what the customer kept", async () => {
    const store = await loaded();
    store.registerReturn(wantedOf(saleOf(store.day.value.sales, "v8")), lines);
    expect(lastToast()?.text).toBe("Se registró la devolución");
    await sent();
    expect(saleOf(store.day.value.sales, "v8").items[0]?.quantity).toBe(20);
  });

  it("RNF-08: «Deshacer» sends nothing", async () => {
    const store = await loaded();
    store.registerReturn(wantedOf(saleOf(store.day.value.sales, "v8")), lines);
    lastToast()?.onUndo?.();
    await sent();
    expect(api.saveReturn).not.toHaveBeenCalled();
  });

  it.each(failures)("RF-GE-05: not sent (%s), «Reintentar» sends it", async (kind) => {
    const store = await loaded();
    vi.mocked(api.saveReturn).mockRejectedValueOnce(httpFailure(kind));
    store.registerReturn(wantedOf(saleOf(store.day.value.sales, "v8")), lines);
    await sent();
    expect(lastToast()?.text).toBe("No se pudo registrar la devolución");
    await lastToast()?.failure?.onRetry();
    expect(api.saveReturn).toHaveBeenCalledTimes(2);
  });
});
