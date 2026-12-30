// RF-AN-04 (S5 UI-5): the menu's numbers follow who is in and what they may see: other permissions or another account
// start them again at 0, before asking, in a new round; the same account and permissions leave them.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { anomalyCountRound } from "@domain/Anomaly/anomalyCountRound";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import type { PermissionId } from "@modules/access/shared/types";
import type { SignedInAccount } from "@shared/login/types";
import { followAccount } from "./followAccount";

vi.mock("@domain/DeviceCatalog/deviceCatalog", () => ({ catalogReader: vi.fn(async () => undefined) }));

const seller: PermissionId[] = ["sell.charge", "products.view"];
const account = (email: string, permissions: PermissionId[]): SignedInAccount => ({
  account: { name: "Usuario de prueba", email, initials: "UP" },
  fingerprint: null,
  permissions,
  sessionRef: null,
  offline: { isOn: false, hours: 12 },
  asksBeforeCharge: true,
});
const nobody = { email: "", permissions: null };
const first = "usuario1@ejemplo.com";
const second = "usuario2@ejemplo.com";

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage({ length: 0 } as Storage));
  vi.stubGlobal("sessionStorage", memoryStorage({ length: 0 } as Storage));
});
afterEach(() => {
  vi.unstubAllGlobals();
  openAnomalyCount.value = 0;
});

describe("the menu's numbers", () => {
  it("S5 UI-5: other permissions or another account start the menu's numbers again, before asking: none of the one before", () => {
    followAccount(nobody, account(first, seller));
    openAnomalyCount.value = 31;
    const round = anomalyCountRound.value;
    followAccount({ email: first, permissions: new Set(seller) }, account(first, seller));
    expect([openAnomalyCount.value, anomalyCountRound.value]).toEqual([31, round]);
    followAccount({ email: first, permissions: new Set(seller) }, account(second, seller));
    expect([openAnomalyCount.value, anomalyCountRound.value]).toEqual([0, round + 1]);
  });

  it("S5 UI-5: losing a permission starts them again too", () => {
    followAccount(nobody, account(first, seller));
    openAnomalyCount.value = 7;
    followAccount({ email: first, permissions: new Set(seller) }, account(first, ["sell.charge"]));
    expect(openAnomalyCount.value).toBe(0);
  });
});
