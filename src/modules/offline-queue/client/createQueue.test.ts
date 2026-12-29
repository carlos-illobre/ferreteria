// ADR-0060 §1 and §2: what was done waits on the device, in order, until the server has it.
import { describe, expect, it, vi } from "vitest";
import { undoneKind } from "../shared/undoneKind";
import { createKeyKeeper, type KeptKey } from "./keyKeeper";
import type { KeptEntry } from "./queueDb";
import { createQueue } from "./createQueue";
import { isHeld } from "./keptEntries";
import { deviceKey, operation, rowsOf, testDevice, type TestDevice } from "./queueFixtures";
import { unseal } from "./unseal";

const signedIn = async (id = "k1"): Promise<TestDevice> => {
  const device = await testDevice();
  await device.keeper.keep(deviceKey(id));
  return device;
};
const placesOf = async (device: TestDevice): Promise<[string, number][]> =>
  (await rowsOf(device)).map(({ keyId, position }) => [keyId, position]);

const rest = { others: 0, unreadable: [], closedAccount: [], leftBehind: 0 };

describe("keeping what was done", () => {
  it("RF-SC-13: in order, with no hole", async () => {
    const device = await signedIn();
    const [one, two] = [operation(), operation()];
    await device.queue.add(one, 0);
    await device.queue.add(two, 0);
    expect(await placesOf(device)).toEqual([
      ["k1", 1],
      ["k1", 2],
    ]);
    expect(await device.queue.waiting()).toEqual({ mine: [one, two], ...rest });
  });

  it("ADR-0060 §2: two tabs at once never take the same place", async () => {
    const device = await signedIn();
    const other = await testDevice(device.name);
    other.tab.write(device.tab.read());
    const all = [device, other].flatMap(({ queue }) => [1, 2, 3].map(() => queue.add(operation(), 0)));
    await Promise.all(all);
    expect((await placesOf(device)).map(([, position]) => position)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("RF-SC-09: it is there after closing and opening again", async () => {
    const device = await signedIn();
    const one = operation();
    await device.queue.add(one, 0);
    device.db.close();
    const again = await testDevice(device.name);
    again.tab.write(device.tab.read());
    expect((await again.queue.waiting()).mine).toEqual([one]);
  });

  it("ADR-0060 §2: without a key nothing is kept, and it says so", async () => {
    const device = await testDevice();
    await expect(device.queue.add(operation(), 0)).rejects.toThrow("Nobody's key");
    expect(await rowsOf(device)).toEqual([]);
  });

  it("RF-SC-07: one that cannot be written fails, and is not there", async () => {
    const device = await signedIn();
    const { db, keeper } = device;
    const full = Object.create(db, {
      transaction: {
        value: (stores: string[], mode?: IDBTransactionMode) => {
          const transaction = db.transaction(stores, mode);
          if (mode === "readwrite") transaction.abort();
          return transaction;
        },
      },
    }) as IDBDatabase;
    const broken = createQueue({ db: full, key: keeper.read, now: () => 0 });
    await expect(broken.add(operation(), 0)).rejects.toThrow();
    expect(await rowsOf(device)).toEqual([]);
  });

  it("RF-SC-24 RF-SC-34: another sign-in sees that something waits, not what", async () => {
    const device = await signedIn();
    await device.queue.add(operation(), 0);
    await device.keeper.keep(deviceKey("k2"));
    const own = operation();
    await device.queue.add(own, 0);
    expect(await device.queue.waiting()).toEqual({ mine: [own], ...rest, others: 1 });
    await device.keeper.forget();
    expect(await device.queue.waiting()).toEqual({ mine: [], ...rest, others: 2 });
  });
});

describe("«Deshacer» (RF-SC-08)", () => {
  it("replaces it, in its place, with one that does nothing", async () => {
    const device = await signedIn();
    const [one, two] = [operation(), operation()];
    await device.queue.add(one, 5000);
    await device.queue.add(two, 5000);
    expect(await device.queue.undo(one.id)).toBe(true);
    expect(await placesOf(device)).toHaveLength(2);
    expect((await device.queue.waiting()).mine).toEqual([two]);
    const [undone] = await rowsOf(device);
    const key = await createKeyKeeper(device.db, device.tab).read();
    expect(await unseal(key as KeptKey, undone as KeptEntry)).toEqual({
      ...one,
      kind: undoneKind,
      data: null,
    });
    expect(isHeld(undone as KeptEntry, device.clock.now)).toBe(false);
  });

  it("late, unknown or already gone: it says no and changes nothing", async () => {
    const device = await signedIn();
    const one = operation();
    await device.queue.add(one, 5000);
    expect(await device.queue.undo(crypto.randomUUID())).toBe(false);
    device.clock.now += 5000;
    expect(await device.queue.undo(one.id)).toBe(false);
    expect((await device.queue.waiting()).mine).toEqual([one]);
  });

  it("gone while it was being replaced: it does not come back", async () => {
    const device = await signedIn();
    const one = operation();
    await device.queue.add(one, 5000);
    const [entry] = await rowsOf(device);
    const { encrypt } = crypto.subtle;
    vi.spyOn(crypto.subtle, "encrypt").mockImplementationOnce(async (...how) => {
      await device.queue.drop(entry as KeptEntry);
      return encrypt.apply(crypto.subtle, how);
    });
    expect(await device.queue.undo(one.id)).toBe(false);
    expect(await rowsOf(device)).toEqual([]);
  });

  it("RF-SC-18: a clock put back does not hold one for hours", async () => {
    const device = await signedIn();
    await device.queue.add(operation(), 5000);
    const [entry] = await rowsOf(device);
    expect(isHeld(entry as KeptEntry, device.clock.now)).toBe(true);
    expect(isHeld(entry as KeptEntry, device.clock.now - 3_600_000)).toBe(false);
  });
});

it("RF-SC-08: once its «Deshacer» is over it may go, and cannot be undone; a page that opens frees every one, whoever left it", async () => {
  const device = await signedIn();
  const [one, two] = [operation(), operation()];
  await device.queue.add(one, 60_000);
  await device.queue.add(two, 60_000);
  await device.queue.release(one.id);
  const held = async (): Promise<boolean[]> =>
    (await rowsOf(device)).map((entry) => isHeld(entry, device.clock.now));
  expect(await held()).toEqual([false, true]);
  expect(await device.queue.undo(one.id)).toBe(false);
  await device.keeper.keep(deviceKey("k2"));
  await device.queue.add(operation(), 60_000);
  expect(await held()).toEqual([false, true, true]);
  await device.keeper.forget();
  await device.queue.release();
  expect(await held()).toEqual([false, false, false]);
});
