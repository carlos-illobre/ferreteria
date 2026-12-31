// CU-10 RF-VE-08 (#483): «¿Se devolvió la plata?» when a paper sale is voided on a later day, and only then.
import { describe, expect, it, vi } from "vitest";
import { besideButton } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import type { DaySale } from "@shared/sales/types";
import * as api from "./api";
import { asksMoneyBack } from "./asksMoneyBack";
import { inScreen, loaded, resetEachTest, sent } from "./salesTestStore";
import { useReason, type Reason } from "./useReason";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

const paper: DaySale = {
  ...{ id: "v1", time: null, summary: "Pinceleta", total: 5000, returned: 0, inCash: 5000 },
  ...{ items: [{ lineId: "v1-0", name: "Pinceleta", quantity: 1, unit: null }], paymentMethod: "cash" },
  ...{ invoiceType: "B", customer: null, voidNote: null },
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
});
