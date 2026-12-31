// What is given back of a purchase on account, as the reason window says it (CU-10, RF-VE-08; ADR-0046 «Stores del
// frontend»): the person never hands over another amount than the one it says.
import { describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import * as api from "./api";
import { drawn, opened, paidBy, saleOf } from "./moneyBackTestStore";
import { inScreen, loaded, resetEachTest, sent } from "./salesTestStore";
import { useReason } from "./useReason";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

describe("the window (RF-VE-08)", () => {
  it("RF-VE-08: voiding says what to give back and by which means; it waits until it is known", async () => {
    const store = await loaded();
    const first = inScreen(store, () => useReason("void", saleOf(store)));
    expect(first.money.isLoading).toBe(true);
    const last = await opened(store, "void");
    expect([last().problems, last().money.isLoading]).toEqual([[], false]);
    expect(last().money.text).toBe(
      "Hay que devolverle $ 30.000 en efectivo y $ 20.000 por Mercado Pago, de lo que ya pagó de esta compra.",
    );
    last().confirm();
    await drawn();
    expect(saleOf(store).voidNote).toBe(
      "Anulada a las 19:05. Motivo: «se cobró mal». Se devolvieron $ 30.000 en efectivo y $ 20.000 por Mercado Pago.",
    );
    await sent();
    expect(api.saveVoid).toHaveBeenCalledWith(
      expect.objectContaining({
        moneyBack: [
          { method: "mp", amount: 20_000 },
          { method: "cash", amount: 30_000 },
        ],
      }),
      expect.any(String),
    );
    // RF-VE-09: the day comes again, with what left its cash.
    expect(api.getSalesDay).toHaveBeenLastCalledWith("2026-12-11");
  });

  it("RF-VE-08: a return says it as the products are picked; with none, nothing", async () => {
    vi.mocked(api.getAccountPaid).mockResolvedValueOnce(paidBy(["transfer", 100_000]));
    const last = await opened(await loaded(), "return");
    expect(last().money.text).toBe(
      "No hay que devolverle plata: lo que ya pagó cuenta para lo que se queda.",
    );
    last().step(1, 1);
    await drawn();
    // It keeps 24 m and 3: $ 97.800.
    expect(last().money.text).toBe(
      "Hay que devolverle $ 2.200 por transferencia, de lo que ya pagó de esta compra.",
    );
    for (const index of [1, 0, 0]) {
      last().step(index, -1);
      await drawn();
    }
    expect([last().back, last().money.text]).toEqual([[0, 0], null]);
  });

  it("RF-VE-08: nobody paid of it, there is nothing to give back", async () => {
    vi.mocked(api.getAccountPaid).mockResolvedValueOnce(paidBy());
    const last = await opened(await loaded(), "void");
    expect(last()).toMatchObject({ problems: [], money: { isLoading: false, text: null, parts: [] } });
  });

  it("RF-VE-08: a payment since it opened: nothing is voided, it says the new amount and asks again", async () => {
    const store = await loaded();
    store.layer.value = { kind: "void", saleId: "v8" };
    const last = await opened(store, "void");
    vi.mocked(api.getAccountPaid).mockResolvedValue(paidBy(["cash", 60_000]));
    last().confirm();
    await drawn();
    expect([saleOf(store).voidNote, store.layer.value?.kind]).toEqual([null, "void"]);
    expect(last().money.text).toBe(
      "Cambió lo que hay que devolver. Hay que devolverle $ 60.000 en efectivo, de lo que ya pagó de esta compra.",
    );
    last().confirm();
    await drawn();
    expect(saleOf(store).voidNote).toContain("Se devolvieron $ 60.000 en efectivo.");
    vi.mocked(api.getAccountPaid).mockReset();
  });

  it("RF-VE-08: all of it already given back since: it says so", async () => {
    const store = await loaded();
    const last = await opened(store, "void");
    vi.mocked(api.getAccountPaid).mockResolvedValueOnce(paidBy());
    last().confirm();
    await drawn();
    expect(last().money.text).toBe("Cambió lo que hay que devolver. Ahora no hay que devolverle plata.");
  });

  it("RF-GE-02: not known again (offline), it goes on: the server checks it", async () => {
    const store = await loaded();
    const last = await opened(store, "void");
    vi.mocked(api.getAccountPaid).mockRejectedValueOnce(httpFailure("offline"));
    last().confirm();
    await drawn();
    expect(saleOf(store).voidNote).not.toBeNull();
  });

  it("RF-VE-08: closed while it was asked again, nothing is sent", async () => {
    const store = await loaded();
    store.layer.value = { kind: "void", saleId: "v8" };
    const last = await opened(store, "void");
    last().confirm();
    store.layer.value = null;
    await drawn();
    expect(saleOf(store).voidNote).toBeNull();
  });
});
