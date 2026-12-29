// ADR-0060 §3 (RF-SC-21): the key of a sign-in in two halves.
import { describe, expect, it } from "vitest";
import { createKeyKeeper, type KeptKey } from "./keyKeeper";
import { settled, written } from "./queueDb";
import { deviceKey, operation, tabValue, testDevice } from "./queueFixtures";
import { seal } from "./seal";
import { unseal } from "./unseal";

const halvesOf = (db: IDBDatabase): Promise<{ half: Uint8Array }[]> =>
  settled(db.transaction("halves").objectStore("halves").getAll());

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
    const [kept] = await halvesOf(db);
    expect(tab.read()).not.toContain(given.secret);
    expect(Buffer.from(kept?.half as Uint8Array).toString("base64url")).not.toBe(given.secret);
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
    expect(await halvesOf(db)).toHaveLength(1);
    expect((await keeper.read())?.id).toBe("k2");
  });

  it("D1: two tabs of the same sign-in, each with its own halves, open what the other closed", async () => {
    const one = await testDevice();
    const two = await testDevice(one.name);
    const given = deviceKey("k1");
    await one.keeper.keep(given);
    await two.keeper.keep(given);
    const entry = await seal((await one.keeper.read()) as KeptKey, 1, { a: 1 });
    expect(await unseal((await two.keeper.read()) as KeptKey, entry)).toEqual({ a: 1 });
    await two.keeper.forget();
    expect(await one.keeper.read()).toBeNull();
  });

  it("D1: halves that are not a pair are no key: nothing is closed that nobody could open", async () => {
    const { tab, keeper } = await testDevice();
    await keeper.keep(deviceKey("k1"));
    const kept = JSON.parse(tab.read() as string) as { half: string };
    tab.write(JSON.stringify({ ...kept, half: "A".repeat(43) }));
    expect(await keeper.read()).toBeNull();
  });

  it.each(["{no", "3", '{"id":"k1"}'])(
    "D6: a tab's value that is not one (%s) counts as none",
    async (value) => {
      const { tab, keeper } = await testDevice();
      tab.write(value);
      expect(await keeper.read()).toBeNull();
    },
  );

  it("a tab that takes its key again leaves one half, and the other tabs' stay", async () => {
    const one = await testDevice();
    const two = await testDevice(one.name);
    const given = deviceKey("k1");
    await two.keeper.keep(given);
    for (let time = 0; time < 3; time += 1) await one.keeper.keep(given);
    expect(await halvesOf(one.db)).toHaveLength(2);
    expect(await two.keeper.read()).not.toBeNull();
  });

  it.each([7, { print: "y" }, { half: "x", print: "y" }, { half: new Uint8Array(3), print: "y" }])(
    "a damaged half on the disk is no key, and what waits is told all the same",
    async (damaged) => {
      const { db, keeper, queue } = await testDevice();
      await keeper.keep(deviceKey("k1"));
      await queue.add(operation(), 0);
      await written(db, ["halves"], async (transaction) => {
        const halves = transaction.objectStore("halves");
        for (const name of await settled(halves.getAllKeys())) halves.put(damaged, name);
      });
      expect(await keeper.read()).toBeNull();
      expect(await queue.waiting()).toMatchObject({ mine: [], others: 1 });
    },
  );

  it("what is not a key of 32 bytes is refused, and the one before stays", async () => {
    const { keeper } = await testDevice();
    await keeper.keep(deviceKey("k1"));
    await expect(keeper.keep({ id: "k2", secret: "AAAA", last: 0 })).rejects.toThrow("not a key");
    expect((await keeper.read())?.id).toBe("k1");
  });
});
