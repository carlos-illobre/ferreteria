// RF-SC-04, RF-SC-10, RF-SC-21 (ADR-0060 §2, §3): what the device keeps to open without the server, and forgets.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accountOf, newDevice, openPage, sellOf } from "./offlineTestDevice";

const tabKey = `${import.meta.env.BASE_URL}|ferrebress-queue-key`;
const keyInTab = (): string | null => sessionStorage.getItem(tabKey);

beforeEach(() => newDevice());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("the copy to open without the server", () => {
  it("RF-SC-10: who is in and Vender's settings, also after reloading; never the customers", async () => {
    const { offlineDevice } = await openPage();
    expect(await offlineDevice.read()).toBeNull();
    await offlineDevice.keep(accountOf("s1"));
    const again = await openPage();
    expect(await again.offlineDevice.read()).toEqual({
      ...{ version: 1, account: accountOf("s1") },
      sell: { ...sellOf(1000), customers: [] },
    });
  });

  it("RF-SC-21: another tab, without this sign-in's key, opens nothing", async () => {
    await (await openPage()).offlineDevice.keep(accountOf("s1"));
    const other = await openPage({ isAnotherTab: true });
    expect(await other.offlineDevice.read()).toBeNull();
  });

  it("ADR-0060 §3: one key per sign-in: the same one asks for it once, another one for its own", async () => {
    const { offlineDevice, key } = await openPage();
    await offlineDevice.keep(accountOf("s1"));
    await offlineDevice.keep(accountOf("s1", ["sell.charge", "sales.view"]));
    expect(key).toHaveBeenCalledOnce();
    expect((await offlineDevice.read())?.account.permissions).toContain("sales.view");
    await offlineDevice.keep(accountOf("s2"));
    expect(key).toHaveBeenCalledTimes(2);
  });

  it("Vender's settings of now replace the ones it had; without a copy there is nothing to change", async () => {
    const { offlineDevice } = await openPage();
    await offlineDevice.keepSell(sellOf(500));
    expect(await offlineDevice.read()).toBeNull();
    await offlineDevice.keep(accountOf("s1"));
    await offlineDevice.keepSell(sellOf(500));
    expect((await offlineDevice.read())?.sell).toEqual({ ...sellOf(500), customers: [] });
  });
});

describe("what is not kept", () => {
  it("RF-SC-04: whoever may not sell any more loses what it had", async () => {
    const { offlineDevice } = await openPage();
    await offlineDevice.keep(accountOf("s1"));
    await offlineDevice.keep(accountOf("s1", ["sales.view"]));
    expect(await offlineDevice.read()).toBeNull();
    expect(keyInTab()).toBeNull();
  });

  it.each([
    ["RF-SC-03: with the function off", { kept: "off" }, accountOf("s1")],
    ["in a build that does not have it", { built: "" }, accountOf("s1")],
    ["RF-SC-04: for whoever may not sell", {}, accountOf("s1", ["sales.view"])],
  ])("%s", async (_, how, account) => {
    newDevice(how);
    const { offlineDevice, key } = await openPage();
    await offlineDevice.keep(account);
    await offlineDevice.keepSell(sellOf(500));
    await offlineDevice.forget();
    expect(await offlineDevice.read()).toBeNull();
    expect(key).not.toHaveBeenCalled();
  });

  it("a server that does not give the key, or a browser without a database, stops nobody", async () => {
    const { offlineDevice, key } = await openPage();
    key.mockRejectedValueOnce(new Error("409"));
    await offlineDevice.keep(accountOf("s1"));
    expect(await offlineDevice.read()).toBeNull();
    vi.stubGlobal("indexedDB", undefined);
    const broken = await openPage();
    await broken.offlineDevice.keep(accountOf("s1"));
    expect(await broken.offlineDevice.read()).toBeNull();
  });
});

describe("«Salir» (RF-SC-21, RNF-29)", () => {
  it("nothing opens any more, not even in a tab the browser puts back", async () => {
    const { offlineDevice } = await openPage();
    await offlineDevice.keep(accountOf("s1"));
    const restored = String(keyInTab());
    await offlineDevice.forget();
    expect(keyInTab()).toBeNull();
    sessionStorage.setItem(tabKey, restored);
    expect(await (await openPage()).offlineDevice.read()).toBeNull();
  });

  it("while it was being kept: it is not kept after leaving", async () => {
    const { offlineDevice, sell } = await openPage();
    const isOut = new AbortController();
    sell.mockImplementationOnce(
      () => new Promise((resolve) => isOut.signal.addEventListener("abort", () => resolve(sellOf(1000)))),
    );
    const keeping = offlineDevice.keep(accountOf("s1"));
    await vi.waitFor(() => expect(sell).toHaveBeenCalled());
    await offlineDevice.forget();
    isOut.abort();
    await keeping;
    expect(await offlineDevice.read()).toBeNull();
    expect(keyInTab()).toBeNull();
  });
});
