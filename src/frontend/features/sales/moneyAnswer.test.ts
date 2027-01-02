// CU-10 RF-VE-08 (#483): «¿Se devolvió la plata?» when a paper sale is voided on a later day, and only then.
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { besideButton } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import type { DaySale } from "@shared/sales/types";
import * as api from "./api";
import { asksMoneyBack } from "./asksMoneyBack";
import { inScreen, loaded, resetEachTest, sent } from "./salesTestStore";
import { useReason, type Reason } from "./useReason";

vi.mock("./mocks/api", { spy: true });
resetEachTest();
// As app/main.tsx sets it at start (ADR-0055 §2).
toastSettings.isCancelled = isCancelledRequest;

const paper: DaySale = {
  ...{ id: "v1", time: null, summary: "Pinceleta", total: 5000, returned: 0, inCash: 5000 },
  ...{ items: [{ lineId: "v1-0", name: "Pinceleta", quantity: 1, unit: null }], paymentMethod: "cash" },
  ...{ invoiceType: "B", customer: null, voidNote: null, seller: null, loadedBy: null },
};

it("RF-VE-08: asked of a void of a paper sale, on a later day, with something left to give back", () => {
  expect(asksMoneyBack("void", paper, false)).toBe(true);
  expect(asksMoneyBack("void", paper, true)).toBe(false);
  expect(asksMoneyBack("return", paper, false)).toBe(false);
  expect(asksMoneyBack("void", { ...paper, time: "10:12" }, false)).toBe(false);
  expect(asksMoneyBack("void", { ...paper, paymentMethod: "account" }, false)).toBe(false);
  expect(asksMoneyBack("void", { ...paper, returned: 5000 }, false)).toBe(false);
});

describe("the window of another day's paper sale", () => {
  const opened = async () => {
    const store = await loaded();
    store.day.value = { ...store.day.value, date: "2026-12-09", sales: [paper] };
    store.layer.value = { kind: "void", saleId: paper.id };
    const renders: Reason[] = [];
    inScreen(store, () => {
      const reason = useReason("void", paper);
      renders.push(reason);
      return reason;
    });
    const last = (): Reason => renders.at(-1) as Reason;
    const answer = async (value: string): Promise<void> => {
      last().asked.answer(value);
      await vi.advanceTimersByTimeAsync(0);
    };
    return { store, last, answer };
  };
  const note = "Anulada el 11/12 a las";

  it("RF-VE-08: nothing chosen beforehand: the button says what is missing", async () => {
    const { last, answer } = await opened();
    expect([last().asked.isMoneyBack, besideButton(last().problems)]).toEqual([
      "",
      "Falta decir si se devolvió la plata.",
    ]);
    await answer("true");
    expect(last().problems).toEqual([]);
  });

  it.each([
    ["false", false, true],
    ["true", true, false],
  ])("RF-VE-08: answered %s, it is sent and the sale says it", async (value, isMoneyBack, isSaid) => {
    const { store, last, answer } = await opened();
    await answer(value);
    last().confirm();
    await vi.advanceTimersByTimeAsync(0);
    const shown = String(store.day.value.sales[0]?.voidNote);
    expect([shown.startsWith(note), shown.includes("No se devolvió la plata.")]).toEqual([true, isSaid]);
    await sent();
    expect(vi.mocked(api.saveVoid).mock.lastCall?.[0]).toMatchObject({ saleId: "v1", isMoneyBack });
  });

  it("RNF-08: «Deshacer» sends nothing, and the sale is as it was", async () => {
    const { store, last, answer } = await opened();
    await answer("false");
    last().confirm();
    await vi.advanceTimersByTimeAsync(0);
    lastToast()?.onUndo?.();
    await sent();
    expect(api.saveVoid).not.toHaveBeenCalled();
    expect(store.day.value.sales).toEqual([paper]);
  });

  it("RF-VE-08: left open since the day before, it did not ask: refused, the window opens again and asks", async () => {
    const store = await loaded();
    const { today } = store.data;
    store.day.value = { ...store.day.value, sales: [paper] };
    vi.mocked(api.saveVoid).mockRejectedValueOnce(
      new HttpError({ kind: "saveFailed", status: 409, code: "money_back_unsaid", message: "x" }),
    );
    vi.mocked(api.getSalesData).mockResolvedValueOnce({ ...store.data, today: "2026-12-12" });
    const picked = { reason: "Se cobró mal", other: "", back: [1], isMoneyBack: "" };
    store.voidSale({ sale: paper, reason: "x", money: [], picked, isMoneyBack: null });
    await sent();
    await vi.advanceTimersByTimeAsync(0);
    expect([today, store.data.today]).toEqual(["2026-12-11", "2026-12-12"]);
    expect(lastToast()?.text).toBe(
      "No se pudo anular la venta en papel: falta decir si se devolvió la plata",
    );
    expect(store.layer.value).toMatchObject({ kind: "void", saleId: "v1", picked });
    const again = inScreen(store, () => useReason("void", paper));
    expect([again.asked.isAsked, besideButton(again.problems)]).toEqual([
      true,
      "Falta decir si se devolvió la plata.",
    ]);
  });
});
