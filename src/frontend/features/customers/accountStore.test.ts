// The store of Cliente (CU-14, RF-CC-03, RF-CC-04, RF-CC-05, RF-US-22; ADR-0046 «Stores del frontend», ADR-0027 §3): the debt
// at today's prices, and charging all or part of it with «Deshacer» and «Reintentar».
import { h } from "preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { httpFailure } from "@lib/http/httpFailure";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { accountDebt } from "@shared/customers/accountDebt";
import { AccountContext } from "./AccountContext";
import { failures, keysOf, loaded, retried } from "./accountTestStore";
import * as api from "./api";
import { useAccount } from "./useAccount";
import { hasChargeSide } from "./hasChargeSide";
import { myPermissions } from "@domain/Access/myPermissions";

vi.mock("./mocks/api", { spy: true });

// The debt is asked again first.
const asked = (): Promise<void> => vi.advanceTimersByTimeAsync(0).then(() => undefined);
const sent = (): Promise<void> => vi.advanceTimersByTimeAsync(5000).then(() => undefined);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

describe("the debt (RF-CC-04)", () => {
  it("RF-CC-04: at today's prices; «Cuánto paga» starts with all of it; the purchases oldest first", async () => {
    const store = await loaded();
    expect(store.debt.value).toBe(accountDebt(store.account.value, store.products.value));
    expect(store.amount.value).toBe(store.debt.value);
    expect(store.purchases.value.map(({ date }) => date)).toEqual(["14/11", "21/11", "04/12", "11/12"]);
  });

  it("RF-CC-04: a row opens its calculation; touched again, it closes", async () => {
    const store = await loaded();
    store.toggleLine(2);
    expect(store.openLine.value).toBe(2);
    store.toggleLine(2);
    expect(store.openLine.value).toBeNull();
  });

  it("CU-14: every piece of Cliente reads the same store", async () => {
    const store = await loaded();
    expect(runHook(useAccount, (inner) => h(AccountContext.Provider, { value: store }, inner))).toBe(store);
  });
});

describe("charging (RF-CC-03, RF-CC-05)", () => {
  it("RF-CC-05: a part pays the oldest first, shows at once and is sent 5 s later", async () => {
    const store = await loaded();
    const debt = store.debt.value;
    store.amount.value = 200000;
    store.method.value = "transfer";
    store.isPaying.value = true;
    store.pay();
    await asked();
    expect([store.debt.value, store.isPaying.value, store.account.value.payments[0]?.amount]).toEqual([
      debt - 200000,
      false,
      200000,
    ]);
    expect(lastToast()?.text).toBe(`Se cobró $ 200.000 · le queda debiendo ${formatMoney(debt - 200000)}`);
    await sent();
    expect(api.savePayment).toHaveBeenCalledExactlyOnceWith(
      "la",
      { amount: 200000, method: "transfer" },
      expect.any(String),
    );
  });

  it("RF-CC-03: all of it: up to date", async () => {
    const store = await loaded("pr");
    store.pay();
    await asked();
    expect([store.debt.value, store.account.value.lines, lastToast()?.text]).toEqual([
      0,
      [],
      "Se cobró · está al día",
    ]);
    await sent();
  });

  it("RF-CC-03: nothing typed charges nothing", async () => {
    const store = await loaded();
    store.amount.value = null;
    store.pay();
    await asked();
    expect(toastList.value).toEqual([]);
  });

  it("RNF-08: «Deshacer» brings the debt back and nothing is sent", async () => {
    const store = await loaded("dt");
    const before = store.account.value;
    store.pay();
    await asked();
    lastToast()?.onUndo?.();
    await sent();
    expect([store.account.value, store.amount.value]).toEqual([before, store.debt.value]);
    expect(api.savePayment).not.toHaveBeenCalled();
  });

  it.each(failures)(
    "RF-GE-05: not sent (%s), it says so and «Reintentar» sends it with the same key",
    async (kind) => {
      const store = await loaded("vn");
      vi.mocked(api.savePayment).mockRejectedValueOnce(httpFailure(kind));
      store.amount.value = 1000;
      store.pay();
      await asked();
      await sent();
      expect(lastToast()?.text).toBe("No se pudo guardar el cobro de $ 1.000");
      await retried();
      expect([
        vi.mocked(api.savePayment).mock.calls.length,
        keysOf(vi.mocked(api.savePayment).mock.calls).size,
      ]).toEqual([2, 1]);
    },
  );
});

describe("the charging column (RF-CC-03, RF-US-22)", () => {
  afterEach(() => {
    myPermissions.value = null;
  });

  it("RF-US-22: sin «Cobrar cuentas» no hay columna para cobrar y la cuenta ocupa todo el ancho; con el permiso, sí", () => {
    myPermissions.value = new Set(["customers.view"]);
    expect(hasChargeSide()).toBe(false);
    myPermissions.value = new Set(["customers.view", "customers.charge"]);
    expect(hasChargeSide()).toBe(true);
  });
});
