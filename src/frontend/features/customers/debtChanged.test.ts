// Charging more than what is owed since it went down (CU-14, RF-CC-03, RF-VE-08; ADR-0046 «Stores del frontend»): nothing is
// charged, what was written stays and the new debt is said.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import type { CustomerData } from "@shared/customers/types";
import type { AccountStore } from "./AccountContext";
import { loaded } from "./accountTestStore";
import * as api from "./api";
import { debtChangedText } from "./debtChangedText";

vi.mock("./mocks/api", { spy: true });
toastSettings.isCancelled = isCancelledRequest;

const wait = async (ms: number): Promise<void> => void (await vi.advanceTimersByTimeAsync(ms));
const retried = async (): Promise<boolean | undefined> => toastList.value[0]?.failure?.onRetry();
const texts = (): string[] => toastList.value.map(({ text }) => text);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

// The same account without its oldest purchase; or with nothing owed.
const lessOwed = ({ account, products, today }: AccountStore, lines = 1): CustomerData => ({
  account: { ...account.value, lines: account.value.lines.slice(0, lines), paidInPart: {} },
  ...{ products: products.value, today },
});
const refused = (code = "debt_changed"): HttpError =>
  new HttpError({ kind: "saveFailed", status: 409, code, message: "x" });

it("RF-CC-03: it went down before charging: what was written stays, until it is corrected", async () => {
  const store = await loaded();
  const written = store.debt.value;
  expect(debtChangedText(store)).toBeNull();
  store.method.value = "mp";
  vi.mocked(api.getCustomerData).mockResolvedValueOnce(lessOwed(store));
  store.pay();
  // Tapped twice, asked once.
  store.pay();
  await wait(0);
  const now = store.debt.value;
  expect(now).toBeLessThan(written);
  expect([store.amount.value, store.method.value, store.isPaying.value]).toEqual([written, "mp", true]);
  expect(debtChangedText(store)).toBe(
    `Cambió lo que debe: ahora son ${formatMoney(now)}. Corregí cuánto paga.`,
  );
  // Not corrected, nothing.
  store.pay();
  await wait(5000);
  expect([texts(), vi.mocked(api.savePayment).mock.calls]).toEqual([[], []]);
  store.amount.value = null;
  expect(debtChangedText(store)).toBeNull();
  store.amount.value = 100;
  store.pay();
  await wait(5000);
  expect(api.savePayment).toHaveBeenCalledExactlyOnceWith(
    "la",
    { amount: 100, method: "mp" },
    expect.any(String),
  );
});

it("RF-CC-03: refused once sent: the debt comes back, a notice stays until the window is seen", async () => {
  const store = await loaded("pr");
  const written = store.debt.value;
  const fresh = lessOwed(store, 0);
  store.pay();
  await wait(0);
  vi.mocked(api.savePayment).mockRejectedValueOnce(refused("nothing_owed"));
  vi.mocked(api.getCustomerData).mockResolvedValueOnce(fresh);
  await wait(5000);
  expect(texts()).toEqual([`No se pudo guardar el cobro de ${formatMoney(written)}: cambió lo que debe`]);
  expect([store.debt.value, store.amount.value]).toEqual([0, written]);
  expect(debtChangedText(store)).toBe("Cambió lo que debe: ahora no debe nada.");
  store.debtChanged.value?.onSeen?.();
  expect(texts()).toEqual([]);
});

it("RF-GE-05: refused on «Reintentar»: its notice gives way to the one that says why", async () => {
  const store = await loaded();
  const before = store.account.value;
  store.amount.value = 1000;
  store.pay();
  await wait(0);
  vi.mocked(api.savePayment)
    .mockRejectedValueOnce(httpFailure("offline"))
    .mockRejectedValueOnce(refused())
    .mockRejectedValueOnce(refused());
  await wait(5000);
  expect(texts()).toEqual(["No se pudo guardar el cobro de $ 1.000"]);
  // The new debt does not come either: the one of before stays.
  vi.mocked(api.getCustomerData).mockRejectedValueOnce(httpFailure("offline"));
  await retried();
  expect(texts()).toEqual(["No se pudo guardar el cobro de $ 1.000: cambió lo que debe"]);
  expect([store.account.value, store.debtChanged.value]).toEqual([before, null]);
  expect(await retried()).toBe(false);
  expect(await retried()).toBe(true);
});

it("RF-CC-03: closed while the debt was asked, nothing is charged", async () => {
  const store = await loaded();
  store.isPaying.value = true;
  store.pay();
  store.isPaying.value = false;
  await wait(5000);
  expect(api.savePayment).not.toHaveBeenCalled();
});
