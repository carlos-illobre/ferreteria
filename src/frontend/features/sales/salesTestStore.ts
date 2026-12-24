// Tests only: the store of Ventas del día y caja loaded from the mocks, with what its tests look at (ADR-0046
// «Stores del frontend»). Each test starts from the same sample day.
import { h, type ComponentChildren } from "preact";
import { afterEach, beforeEach, vi } from "vitest";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import * as api from "./api";
import { createSales } from "./createSales";
import { SalesContext, type SalesStore } from "./SalesContext";
import { salesActions } from "./salesActions";

export const loaded = async (): Promise<SalesStore> => {
  const sales = createSales(await api.getSalesData());
  return { ...sales, ...salesActions(sales) };
};

export const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];

// The 5 s of «Deshacer» go by: what was done is sent.
export const sent = async (): Promise<void> => {
  await vi.advanceTimersByTimeAsync(5000);
};

// A hook of the screen, run with the store as its components have it.
export const inScreen = <T>(store: SalesStore, hook: () => T): T =>
  runHook(hook, (inner: ComponentChildren) => h(SalesContext.Provider, { value: store }, inner));

// Each test file of the store calls it once, after vi.mock("./mocks/api", { spy: true }).
export const resetEachTest = (): void => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    toastList.value = [];
    waitingSends.clear();
  });
};
