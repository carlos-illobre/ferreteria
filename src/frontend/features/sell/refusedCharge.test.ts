// CU-25 RF-SC-07 RF-SC-11: a charge this device cannot keep in a cut is refused at once, and never says «Cobrado».
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { offlineSales } from "@domain/Offline/offlineSales";
import { offlineSwitch } from "@domain/Offline/offlineSwitch";
import { serverContact } from "@domain/Offline/serverContact";
import { unsaved } from "@modules/ui-kit/client/ui/Toast/sendUnsaved";
import { stoppedSaves } from "@modules/ui-kit/client/ui/Toast/stoppedSaves";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import * as api from "./api";
import { loadedSell } from "./sellTestStore";
import type { SellStore } from "./SellContext";

vi.mock("./mocks/api", { spy: true });

const texts = (): string[] => toastList.value.map(({ text }) => text);
const charge = async (store: SellStore, ms = 900): Promise<void> => {
  const charging = store.charge();
  await vi.advanceTimersByTimeAsync(ms);
  await charging;
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(offlineSales, "isReady").mockResolvedValue(true);
  vi.spyOn(offlineSales, "add").mockResolvedValue(true);
  serverContact.onAnswer(new Date().toUTCString());
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
  stoppedSaves.clear();
});

it("RF-SC-07: in a cut without this sign-in's key, it is refused at once: on paper", async () => {
  vi.mocked(offlineSales.isReady).mockResolvedValue(false);
  vi.spyOn(offlineSwitch, "isOn").mockReturnValue(true);
  const check = vi.spyOn(offlineDevice, "check").mockResolvedValue();
  vi.mocked(api.checkPrices).mockReturnValueOnce(new Promise(() => undefined));
  serverContact.onSilence();
  const store = await loadedSell();
  await charge(store, 3000);
  expect(texts()).toEqual(["No se pudo guardar: anotala en papel"]);
  expect(store.lines.value.length).toBeGreaterThan(0);
  expect([waitingSends.size, unsaved().length]).toEqual([0, 1]);
  // The band follows the real key.
  expect(check).toHaveBeenCalledOnce();
  expect(api.saveCharge).not.toHaveBeenCalled();
});

it("RF-SC-11: without knowing since when, it says that and not that 12 hours went by", async () => {
  vi.spyOn(serverContact, "isTooLong").mockReturnValue(true);
  vi.spyOn(serverContact, "isUnknown").mockReturnValue(true);
  await charge(await loadedSell());
  expect(texts()).toEqual(["No sabemos desde cuándo no hay internet: anotala en papel"]);
});
