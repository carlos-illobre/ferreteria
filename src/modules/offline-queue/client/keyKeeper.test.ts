// ADR-0060 §3 (RF-SC-21): the key of a sign-in in two halves.
import { describe, expect, it } from "vitest";
import { createKeyKeeper, type KeptKey } from "./keyKeeper";
import { settled } from "./queueDb";
import { deviceKey, tabValue, testDevice } from "./queueFixtures";
import { seal } from "./seal";
import { unseal } from "./unseal";

describe("the key on the device", () => {
  it("RF-SC-09: a reload keeps it: the same tab opens what it closed before", async () => {
    const { db, tab, keeper } = await testDevice();
    await keeper.keep(deviceKey("k1"));
    const before = await keeper.read();
    const entry = await seal(before as KeptKey, 1, { a: 1 });
    const after = await createKeyKeeper(db, tab).read();
    expect(after?.id).toBe("k1");
    expect(await unseal(after as KeptKey, entry)).toEqual({ a: 1 });
  });

  it("RF-SC-21: neither half is the key, and another tab has none", async () => {
    const { db, tab, keeper } = await testDevice();
    const given = deviceKey("k1");
    await keeper.keep(given);
    const half = await settled(db.transaction("halves").objectStore("halves").get("k1"));
    expect(tab.read()).not.toContain(given.secret);
    expect(Buffer.from(half as Uint8Array).toString("base64url")).not.toBe(given.secret);
    expect(await createKeyKeeper(db, tabValue()).read()).toBeNull();
  });

  it("RF-SC-23: «Salir» kills every copy of the tab, also one the browser restores later", async () => {
    const { db, tab, keeper } = await testDevice();
    await keeper.keep(deviceKey("k1"));
    const restored = tab.read();
    await keeper.forget();
    expect(await keeper.read()).toBeNull();
    tab.write(restored);
    expect(await createKeyKeeper(db, tab).read()).toBeNull();
  });

  it("ADR-0060 §3: a new sign-in leaves no half of the one before", async () => {
    const { db, keeper } = await testDevice();
    await keeper.keep(deviceKey("k1"));
    await keeper.keep(deviceKey("k2"));
    expect(await settled(db.transaction("halves").objectStore("halves").getAllKeys())).toEqual(["k2"]);
  });
});
