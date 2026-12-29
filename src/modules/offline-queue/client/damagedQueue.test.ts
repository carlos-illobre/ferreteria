// ADR-0060 §5: anybody at this browser may change what is on the disk: it never stops what the person does, and it is told.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { QueueAnswer } from "../shared/types";
import { createSender } from "./createSender";
import type { KeptEntry } from "./queueDb";
import { deviceKey, fakeLocks, operation, plant, rowsOf, testDevice, type TestDevice } from "./queueFixtures";

beforeEach(() => vi.stubGlobal("navigator", { locks: fakeLocks() }));

const signedIn = async (): Promise<TestDevice> => {
  const device = await testDevice();
  await device.keeper.keep(deviceKey("k1"));
  return device;
};

const others = { others: 0, unreadable: [], closedAccount: [], leftBehind: 0 };

describe("what is damaged", () => {
  it("D4: one that does not open is counted, and does not hide the others", async () => {
    const device = await signedIn();
    const [one, two] = [operation(), operation()];
    await device.queue.add(one, 0);
    await device.queue.add(two, 0);
    const [damaged] = await rowsOf(device);
    await plant(device, ["entries"], { ...damaged, sealed: "AAAA" });
    expect(await device.queue.waiting()).toEqual({ ...others, mine: [two], unreadable: [1] });
  });

  it.each([
    ["with marks of its own", { failures: -1e9, isUnreadable: true }],
    ["with a vector that is not one", { iv: "a" }],
    ["without an operation", { operationId: null }],
    ["held forever", { heldUntil: "x" }],
  ])("D3: an entry written by hand %s, ahead of the others, stops nobody", async (_, change) => {
    const device = await signedIn();
    const one = operation();
    await device.queue.add(one, 0);
    const [mine] = await rowsOf(device);
    await plant(device, ["entries"], { ...mine, keyId: "x", order: -5, ...change });
    const seen: string[] = [];
    await createSender({
      queue: device.queue,
      turn: "send",
      post: async ({ keyId }) => {
        seen.push(keyId);
        return keyId === "x" ? { result: "notNow", reason: "unknownKey" } : { result: "recorded" };
      },
    })();
    expect(seen).toContain("k1");
    expect(await rowsOf(device)).toHaveLength(1);
    const { mine: left, others: ofOthers, unreadable } = await device.queue.waiting();
    expect([left, ofOthers + unreadable.length]).toEqual([[], 1]);
  });

  it("D3: something that is not even an entry is counted", async () => {
    const device = await signedIn();
    await plant(device, ["entries"], { order: 3 });
    expect(await device.queue.waiting()).toEqual({ ...others, mine: [], unreadable: [3] });
  });

  it("RF-SC-36: the person takes out the ones they saw, and nothing else", async () => {
    const device = await signedIn();
    const one = operation();
    await device.queue.add(one, 0);
    await plant(device, ["entries"], { order: 3 });
    const { unreadable } = await device.queue.waiting();
    await plant(device, ["entries"], { order: 4 });
    await device.queue.discard(unreadable);
    expect(await device.queue.waiting()).toEqual({ ...others, mine: [one], unreadable: [4] });
  });

  it.each(["x", 1.5, 2e9])(
    "D3: with a damaged count of places (%s), adding fails instead of waiting",
    async (count) => {
      const device = await signedIn();
      await plant(device, ["positions", "k1"], count);
      await expect(device.queue.add(operation(), 0)).rejects.toThrow();
      expect(await rowsOf(device)).toEqual([]);
    },
  );

  it("D6: more than the server takes is told, not kept", async () => {
    const device = await signedIn();
    await expect(device.queue.add(operation("note", "x".repeat(90_000)), 0)).rejects.toThrow("more than");
    expect(await rowsOf(device)).toEqual([]);
  });
});

it("with no room to mark that it goes, it goes all the same", async () => {
  const device = await signedIn();
  await device.queue.add(operation(), 0);
  const [entry] = await rowsOf(device);
  const { transaction } = device.db;
  vi.spyOn(device.db, "transaction").mockImplementationOnce((...how) => {
    const full = transaction.apply(device.db, how);
    full.abort();
    return full;
  });
  expect(await device.queue.take(entry as KeptEntry)).toMatchObject({ position: 1 });
});

it("the device's database fails in the middle: that round says so, and the next one goes on", async () => {
  const device = await signedIn();
  await device.queue.add(operation(), 0);
  const drop = vi.spyOn(device.queue, "drop").mockRejectedValueOnce(new Error("The disk failed."));
  const post = async (): Promise<QueueAnswer> => ({ result: "recorded" });
  const send = createSender({ queue: device.queue, turn: "send", post });
  const [first, second] = [send(), createSender({ queue: device.queue, turn: "send", post })()];
  await expect(first).rejects.toThrow("The disk failed.");
  expect((await second).recorded).toHaveLength(1);
  expect(drop).toHaveBeenCalledTimes(2);
});
