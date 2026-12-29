// RF-GE-05 (S11 S-1): a sale is something not saved from «Cobrar» on, whatever comes of checking its prices (RF-PR-13), and
// it never goes on once the person left.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { unsaved } from "@modules/ui-kit/client/ui/Toast/sendUnsaved";
import { stoppedSaves } from "@modules/ui-kit/client/ui/Toast/stoppedSaves";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import * as api from "./api";
import { loadedSell } from "./sellTestStore";

vi.mock("./mocks/api", { spy: true });

const texts = (): string[] => toastList.value.map(({ text }) => text);
const charged = async (promise: Promise<void>): Promise<void> => {
  await vi.advanceTimersByTimeAsync(900);
  await promise;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  whoIsIn.value = null;
  toastList.value = [];
  waitingSends.clear();
  stoppedSaves.clear();
});

describe("leaving while a sale is charged", () => {
  it("S11 S-1: from «Cobrar» on it is something not saved, also while its prices are checked", async () => {
    const store = await loadedSell();
    const charging = store.charge();
    expect(unsaved()).toMatchObject([
      { text: "No se pudo guardar el cobro de $ 95.000", kind: "sale", state: "waiting" },
    ]);
    await charged(charging);
    expect(waitingSends.size).toBe(1);
  });

  it("S11 S-1: whoever left meanwhile charges nothing", async () => {
    const store = await loadedSell();
    whoIsIn.value = "one";
    const charging = store.charge();
    whoIsIn.value = null;
    await charged(charging);
    expect([texts(), waitingSends.size]).toEqual([[], 0]);
  });

  it("S11 S-1 RF-PR-13: stopped by new prices it is still not saved, until it is charged or another starts", async () => {
    const store = await loadedSell();
    const newPrices = {
      newPrices: [
        { id: "p3", listPrice: 9985.3, listIncludesVat: false, vatRate: 21 as const, lastOrderDiscount: 10 },
      ],
      approval: null,
    };
    vi.mocked(api.checkPrices).mockResolvedValueOnce(newPrices);
    await store.charge();
    expect(unsaved()).toMatchObject([{ text: "No se pudo guardar el cobro de $ 95.000", state: "failed" }]);
    await charged(store.charge());
    expect(unsaved()).toMatchObject([{ state: "waiting" }]);
    waitingSends.clear();
    const other = await loadedSell();
    vi.mocked(api.checkPrices).mockResolvedValueOnce(newPrices);
    await other.charge();
    other.startOver();
    expect(unsaved()).toEqual([]);
  });
});
