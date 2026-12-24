// The store of Costos fijos (CU-15, RF-RE-03; ADR-0046 «Stores del frontend»): the month's costs and their
// filter, anotar a cost and confirm a recurring one with «Deshacer», and what fails to send.
import { h } from "preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import type { AddCost } from "@shared/expenses/types";
import * as api from "./api";
import { isPaid } from "./boardCost";
import { createExpenses } from "./createExpenses";
import { ExpensesContext, type ExpensesStore } from "./ExpensesContext";
import { expensesActions } from "./expensesActions";
import { useExpenses } from "./useExpenses";

vi.mock("./mocks/api", { spy: true });

const loaded = async (): Promise<ExpensesStore> => {
  const expenses = createExpenses(await api.getExpensesData());
  return { ...expenses, ...expensesActions(expenses) };
};
const gas: AddCost = {
  category: "Servicios",
  name: "Gas",
  paidOn: "2026-12-11",
  amount: 24600,
  isRecurring: false,
  receiptName: "gas.jpg",
  reading: null,
};
const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];
const sent = async (): Promise<void> => {
  await vi.advanceTimersByTimeAsync(5000);
};
const names = (store: ExpensesStore): string[] => store.shown.value.map(({ name }) => name);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

describe("the month's costs", () => {
  it("RF-RE-03: the category filter, and all again", async () => {
    const store = await loaded();
    store.pickCategory("Impuestos");
    expect(names(store)).toEqual(["Ingresos brutos", "Tasa municipal"]);
    store.pickCategory(null);
    expect(names(store)).toHaveLength(7);
  });

  it("RF-RE-03: on the board a paid cost and one to confirm are told apart", async () => {
    const store = await loaded();
    expect([isPaid(store.costs.value[0] as never), isPaid(store.recurring.value[0] as never)]).toEqual([
      true,
      false,
    ]);
  });

  it("RF-GE-08: the screen's data says how much of the month's AI cap is used", async () => {
    createExpenses({ ...(await api.getExpensesData()), spend: "over" });
    expect(aiSpend.value).toBe("over");
  });

  it("CU-15: every piece of Costos fijos reads the same store", async () => {
    const store = await loaded();
    expect(runHook(useExpenses, (inner) => h(ExpensesContext.Provider, { value: store }, inner))).toBe(store);
  });
});

describe("anotar a cost (RF-RE-03)", () => {
  it("RF-RE-03: shown at once with its icon and sent 5 s later", async () => {
    const store = await loaded();
    store.add(gas);
    expect(store.costs.value.at(-1)).toMatchObject({ name: "Gas", icon: "zap", receiptName: "gas.jpg" });
    expect(lastToast()?.text).toBe("Se anotó el costo fijo");
    await sent();
    expect(api.addCost).toHaveBeenCalledExactlyOnceWith(gas, expect.any(String));
  });

  it("RNF-08: «Deshacer» takes it out and nothing is sent; a tax shows the building", async () => {
    const store = await loaded();
    store.add({ ...gas, category: "Impuestos", name: "Tasa" });
    expect(store.costs.value.at(-1)?.icon).toBe("landmark");
    lastToast()?.onUndo?.();
    await sent();
    expect(names(store)).not.toContain("Tasa");
    expect(api.addCost).not.toHaveBeenCalled();
  });

  it.each(failures)("RF-GE-05: not sent (%s), it stays on screen and «Reintentar» sends it", async (kind) => {
    const store = await loaded();
    vi.mocked(api.addCost).mockRejectedValueOnce(httpFailure(kind));
    store.add(gas);
    await sent();
    expect([store.costs.value.at(-1)?.name, lastToast()?.text]).toEqual(["Gas", "No se pudo guardar «Gas»"]);
    await lastToast()?.failure?.onRetry();
    expect(api.addCost).toHaveBeenCalledTimes(2);
  });
});

describe("confirming a recurring cost (RF-RE-03)", () => {
  it("RF-RE-03: one tap pays it today, sent 5 s later; «Deshacer» puts it back in its place unsent", async () => {
    const store = await loaded();
    const as = store.confirm("r1");
    expect(store.costs.value.at(-1)).toMatchObject({
      id: as,
      name: "Agua",
      paidOn: "2026-12-11",
      isRecurring: true,
    });
    expect(store.recurring.value.map(({ id }) => id)).toEqual(["r2", "r3"]);
    await sent();
    expect(api.confirmCost).toHaveBeenCalledExactlyOnceWith("r1", expect.any(String));
    store.confirm("r3");
    lastToast()?.onUndo?.();
    await sent();
    expect(store.recurring.value.map(({ id }) => id)).toEqual(["r2", "r3"]);
    expect(api.confirmCost).toHaveBeenCalledOnce();
  });

  it("RF-RE-03: one that is not there does nothing", async () => {
    expect((await loaded()).confirm("nadie")).toBeNull();
  });

  it.each(failures)("RF-GE-05: not sent (%s), it says so and «Reintentar» sends it again", async (kind) => {
    const store = await loaded();
    vi.mocked(api.confirmCost).mockRejectedValueOnce(httpFailure(kind));
    store.confirm("r2");
    await sent();
    expect(lastToast()?.text).toBe("No se pudo confirmar «Seguro del local»");
    await lastToast()?.failure?.onRetry();
    expect(api.confirmCost).toHaveBeenCalledTimes(2);
  });
});
