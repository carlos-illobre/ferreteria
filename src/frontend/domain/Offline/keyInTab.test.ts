// RF-SC-07, ADR-0060 §3: whether this tab still has its key, once somebody signs in in another one.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { accountOf, newDevice, newTab, openPage } from "./offlineTestDevice";

beforeEach(() => newDevice());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("RF-SC-07: somebody else signs in in another tab: this one has no key any more, and knows it once it looks", async () => {
  const { offlineDevice } = await openPage();
  await offlineDevice.keep(accountOf("s1"));
  await offlineDevice.check();
  expect(offlineDevice.isReady.value).toBe(true);
  const tab = sessionStorage;
  newTab();
  await (await openPage()).offlineDevice.keep(accountOf("s2"));
  vi.stubGlobal("sessionStorage", tab);
  await offlineDevice.check();
  expect(offlineDevice.isReady.value).toBe(false);
  newDevice({ kept: "off" });
  const off = await openPage();
  await off.offlineDevice.check();
  expect(off.offlineDevice.isReady.value).toBe(false);
});
