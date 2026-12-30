// Tests only (ADR-0046): a page of a device that can go on without internet: its own database, its tab's storage and a server
// that answers what offlineRequests asks.
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { vi, type MockInstance } from "vitest";
import { base64url } from "@modules/offline-queue/shared/base64url";
import type { DeviceKey, QueueAnswer, SealedEntry } from "@modules/offline-queue/shared/types";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import type { whoIsIn as whoIsInNow } from "@domain/KeptForPerson/whoIsIn";
import type { offlineDevice as offlineDeviceNow } from "./offlineDevice";
import type { offlineSales as offlineSalesNow } from "./offlineSales";
import type { serverContact as serverContactNow } from "./serverContact";
import type { SignedInAccount } from "@shared/login/types";
import type { SellScreenData } from "@shared/sell/types";

export const accountOf = (sessionRef: string, permissions = ["sell.charge"]): SignedInAccount => ({
  account: { name: "Usuario de prueba", email: "usuario1@ejemplo.com", initials: "UP" },
  fingerprint: null,
  permissions,
  sessionRef,
  offline: { isOn: true, hours: 12 },
  asksBeforeCharge: true,
});

export const sellOf = (roundMultiple: number): SellScreenData => ({
  customers: [{ id: "c", name: "Plomería Ruiz", invoiceType: "B", canUseAccount: true, debt: null }],
  paymentMethods: [{ id: "cash", name: "Efectivo", surcharge: 0 }],
  settings: {
    ...{ markups: [50], roundMultiple, manualPriceThreshold: 30 },
    ...{ unitSteps: { m: 0.5, kg: 0.1, l: 0.5 }, supplierDiscounts: {} },
  },
  manualPrices: {},
});

const storage = (): Storage => {
  const kept = new Map<string, string>();
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  } as Storage;
};

// Nothing kept, with the function on (or off).
export const newDevice = ({ kept = "on", built = "1" } = {}): void => {
  vi.stubEnv("VITE_OFFLINE", built);
  vi.stubGlobal("indexedDB", new IDBFactory());
  // As the browser: the turn comes later, never at once.
  const request = async (_: string, run: () => Promise<unknown>): Promise<unknown> =>
    Promise.resolve().then(run);
  vi.stubGlobal("navigator", { locks: { request } });
  vi.stubGlobal("localStorage", storage());
  vi.stubGlobal("sessionStorage", storage());
  localValue.write("ferrebress-offline", JSON.stringify({ isOn: kept === "on", hours: 12 }));
};

type Device = typeof offlineDeviceNow;

export interface TestPage {
  offlineDevice: Device;
  offlineSales: typeof offlineSalesNow;
  serverContact: typeof serverContactNow;
  whoIsIn: typeof whoIsInNow;
  send: MockInstance<(entry: SealedEntry) => Promise<QueueAnswer | null>>;
  close: MockInstance<(keyIds: string[]) => Promise<void>>;
  key: MockInstance<() => Promise<DeviceKey>>;
  sell: MockInstance<() => Promise<SellScreenData>>;
}

const newKey = async (): Promise<DeviceKey> => ({
  id: crypto.randomUUID(),
  secret: base64url.encode(crypto.getRandomValues(new Uint8Array(32))),
  last: 0,
});

// Another tab, which starts with nothing of its own.
export const newTab = (): void => void vi.stubGlobal("sessionStorage", storage());

// A page that opens on that device, in the tab there is; the server answered it a moment ago, or not at all (isHeard: false).
export const openPage = async ({ isHeard = true } = {}): Promise<TestPage> => {
  vi.resetModules();
  const { offlineDevice } = await import("./offlineDevice");
  const { offlineRequests } = await import("./offlineRequests");
  const { offlineSales } = await import("./offlineSales");
  const { whoIsIn } = await import("@domain/KeptForPerson/whoIsIn");
  whoIsIn.value = "someone";
  const { serverContact } = await import("./serverContact");
  if (isHeard) serverContact.onAnswer(new Date().toUTCString());
  return {
    ...{ offlineDevice, offlineSales, serverContact, whoIsIn },
    send: vi.spyOn(offlineRequests, "send").mockResolvedValue({ result: "recorded", answer: null }),
    close: vi.spyOn(offlineRequests, "close").mockResolvedValue(),
    key: vi.spyOn(offlineRequests, "key").mockImplementation(newKey),
    sell: vi.spyOn(offlineRequests, "sell").mockResolvedValue(sellOf(1000)),
  };
};
