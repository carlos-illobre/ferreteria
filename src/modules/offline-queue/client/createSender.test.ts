// ADR-0060 §4 (RF-SC-13, RF-SC-16, RF-SC-17): taking what waits to the server.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { QueueAnswer } from "../shared/types";
import { createSender, failuresMax } from "./createSender";
import type { KeptEntry } from "./queueDb";
import { deviceKey, fakeLocks, operation, testDevice, type TestDevice } from "./queueFixtures";

const recorded: QueueAnswer = { result: "recorded", answer: "ok" };

beforeEach(() => {
  vi.stubGlobal("navigator", { locks: fakeLocks() });
});

const deviceWith = async (count: number, holdMs = 0): Promise<TestDevice> => {
  const device = await testDevice();
  await device.keeper.keep(deviceKey("k1"));
  for (let at = 0; at < count; at += 1) await device.queue.add(operation(), holdMs);
  return device;
};
const senderOf = ({ queue, clock }: TestDevice, post: (entry: KeptEntry) => Promise<QueueAnswer | null>) =>
  createSender({ queue, post, now: () => clock.now, turn: "send" });
const left = async ({ queue }: TestDevice): Promise<number[]> =>
  (await queue.entries()).map(({ position }) => position);

describe("a round", () => {
  it("RF-SC-13 RF-SC-17: one at a time, in order, and only what the server has goes from the device", async () => {
    const device = await deviceWith(3);
    const seen: number[] = [];
    const sent = await senderOf(device, async ({ position }) => {
      seen.push(position);
      expect(await left(device)).toContain(position);
      return position === 2 ? { result: "review", answer: "two" } : recorded;
    })();
    expect(seen).toEqual([1, 2, 3]);
    expect(sent).toEqual({
      ...{ recorded: ["ok", "ok"], review: ["two"], unreadable: 0 },
      ...{ hasOthers: false, isCut: false },
    });
    expect(await left(device)).toEqual([]);
  });

  it("RF-SC-13: without an answer it stops, and everything waits", async () => {
    const device = await deviceWith(2);
    const post = vi.fn(async () => null);
    expect(await senderOf(device, post)()).toMatchObject({ isCut: true });
    expect(post).toHaveBeenCalledOnce();
    expect(await left(device)).toEqual([1, 2]);
  });

  it("ADR-0060 §4: one the server fails with stops the round, and is left behind once it did it too many times", async () => {
    const device = await deviceWith(2);
    const send = senderOf(device, async ({ position }) => {
      if (position === 1) throw new Error("500");
      return recorded;
    });
    for (let round = 1; round < failuresMax; round += 1) {
      await send();
      expect(await left(device)).toEqual([1, 2]);
    }
    await send();
    expect(await left(device)).toEqual([1]);
  });

  it("RF-SC-20: another person's, or a key the server does not know, waits; the rest goes", async () => {
    const device = await deviceWith(2);
    await device.keeper.keep(deviceKey("k2"));
    await device.queue.add(operation(), 0);
    const post = vi.fn(async ({ keyId }: KeptEntry): Promise<QueueAnswer> =>
      keyId === "k1" ? { result: "notNow", reason: "otherAccount" } : recorded,
    );
    expect(await senderOf(device, post)()).toMatchObject({ hasOthers: true, recorded: ["ok"] });
    expect(post).toHaveBeenCalledTimes(2);
    expect((await device.queue.entries()).map(({ keyId }) => keyId)).toEqual(["k1", "k1"]);
    const unknown = async (): Promise<QueueAnswer> => ({ result: "notNow", reason: "unknownKey" });
    expect(await senderOf(device, unknown)()).toMatchObject({ hasOthers: false, recorded: [] });
    expect(await device.queue.entries()).toHaveLength(2);
  });

  it("ADR-0060 §5: one that does not open is set aside, kept, and does not go again", async () => {
    const device = await deviceWith(2);
    const post = vi.fn(async ({ position }: KeptEntry): Promise<QueueAnswer> =>
      position === 1 ? { result: "unreadable" } : recorded,
    );
    const send = senderOf(device, post);
    expect(await send()).toMatchObject({ unreadable: 1, recorded: ["ok"] });
    await send();
    expect(post).toHaveBeenCalledTimes(2);
    expect(await left(device)).toEqual([1]);
  });

  it("RF-SC-08: what can still be undone does not go, nor what came after it", async () => {
    const device = await deviceWith(1, 5000);
    await device.queue.add(operation(), 0);
    const post = vi.fn(async () => recorded);
    await senderOf(device, post)();
    expect(post).not.toHaveBeenCalled();
    device.clock.now += 5000;
    await senderOf(device, post)();
    expect(post).toHaveBeenCalledTimes(2);
  });
});

it("ADR-0060 §4: with two tabs, only one sends", async () => {
  const device = await deviceWith(1);
  const post = vi.fn(async () => recorded);
  const [one, two] = await Promise.all([senderOf(device, post)(), senderOf(device, post)()]);
  expect(one).not.toBeNull();
  expect(two).toBeNull();
  expect(post).toHaveBeenCalledOnce();
});
