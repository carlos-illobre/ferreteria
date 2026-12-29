// ADR-0060 §1, §4: what happens while a round goes on: «Deshacer», another operation, another tab.
import { beforeEach, expect, it, vi } from "vitest";
import type { QueueAnswer } from "../shared/types";
import { createSender } from "./createSender";
import type { KeptEntry } from "./queueDb";
import { deviceKey, fakeLocks, operation, rowsOf, testDevice, type TestDevice } from "./queueFixtures";

beforeEach(() => vi.stubGlobal("navigator", { locks: fakeLocks() }));

const recorded: QueueAnswer = { result: "recorded", answer: "ok" };

const deviceWith = async (...holds: number[]): Promise<TestDevice & { ids: string[] }> => {
  const device = await testDevice();
  await device.keeper.keep(deviceKey("k1"));
  const made = holds.map(() => operation());
  for (const [at, hold] of holds.entries()) await device.queue.add(made[at] as (typeof made)[number], hold);
  return { ...device, ids: made.map(({ id }) => id) };
};

it("D2: undone while an earlier one is on its way, what goes is the undone one", async () => {
  const device = await deviceWith(0, 1000);
  const [, second] = await rowsOf(device);
  const seen: KeptEntry[] = [];
  const post = async (entry: KeptEntry): Promise<QueueAnswer> => {
    seen.push(entry);
    if (entry.position === 1) {
      expect(await device.queue.undo(device.ids[1] as string)).toBe(true);
      device.clock.now += 1500;
    }
    return recorded;
  };
  await createSender({ queue: device.queue, post, turn: "send" })();
  expect(seen).toHaveLength(2);
  expect(seen[1]?.sealed).not.toBe(second?.sealed);
});

it("D2: once it went it cannot be undone, also if the clock goes back and it failed", async () => {
  const device = await deviceWith(1000);
  device.clock.now += 1500;
  const send = createSender({
    queue: device.queue,
    turn: "send",
    post: () => Promise.reject(new Error("500")),
  });
  await send();
  device.clock.now -= 1000;
  expect(await device.queue.undo(device.ids[0] as string)).toBe(false);
  expect((await device.queue.waiting()).mine).toHaveLength(1);
  const post = vi.fn(async () => recorded);
  await createSender({ queue: device.queue, turn: "send", post })();
  expect(post).toHaveBeenCalledOnce();
});

it("what another tab already sent is not sent again", async () => {
  const device = await deviceWith(0, 0);
  const post = vi.fn(async (): Promise<QueueAnswer> => {
    const [, second] = await rowsOf(device);
    if (second) await device.queue.drop(second);
    return recorded;
  });
  await createSender({ queue: device.queue, turn: "send", post })();
  expect(post).toHaveBeenCalledOnce();
});

it("D5: added while a round goes on, it goes in the next one, which waits for its turn", async () => {
  const device = await deviceWith(0);
  const seen: number[] = [];
  const send = createSender({
    queue: device.queue,
    turn: "send",
    post: async ({ position }) => {
      seen.push(position);
      if (position === 1) await device.queue.add(operation(), 0);
      return recorded;
    },
  });
  const first = send();
  await vi.waitFor(() => expect(seen).toEqual([1]));
  const [second, again] = [send(), send()];
  expect(again).toBe(second);
  expect((await first).recorded).toHaveLength(1);
  expect((await second).recorded).toHaveLength(1);
  expect(seen).toEqual([1, 2]);
  expect(await rowsOf(device)).toEqual([]);
});

it("RF-SC-13: with two tabs, one at a time: nothing goes twice", async () => {
  const device = await deviceWith(0, 0);
  let going = 0;
  const post = vi.fn(async () => {
    going += 1;
    expect(going).toBe(1);
    await Promise.resolve();
    going -= 1;
    return recorded;
  });
  const tabs = [1, 2].map(() => createSender({ queue: device.queue, post, turn: "send" })());
  expect((await Promise.all(tabs)).map((sent) => sent.recorded.length)).toEqual([2, 0]);
  expect(post).toHaveBeenCalledTimes(2);
});

// Nothing fits on the disk while something is being marked.
const withoutRoom = ({ db }: TestDevice): void => {
  const { transaction } = db;
  vi.spyOn(db, "transaction").mockImplementationOnce((...how) => {
    const full = transaction.apply(db, how);
    full.abort();
    return full;
  });
};

it("D2: it went without room to mark it, and the clock went back: it still cannot be undone", async () => {
  const device = await deviceWith(1000);
  device.clock.now += 1500;
  const [entry] = await rowsOf(device);
  withoutRoom(device);
  expect(await device.queue.take(entry as KeptEntry)).toMatchObject({ isGoing: false });
  device.clock.now -= 1000;
  expect(await device.queue.undo(device.ids[0] as string)).toBe(false);
  expect((await device.queue.waiting()).mine).toHaveLength(1);
});

it("D2: undo began in time and it went while it was being sealed: undo says no", async () => {
  const device = await deviceWith(1000);
  const [entry] = await rowsOf(device);
  const { encrypt } = crypto.subtle;
  vi.spyOn(crypto.subtle, "encrypt").mockImplementationOnce(async (...how) => {
    device.clock.now += 1500;
    withoutRoom(device);
    await device.queue.take(entry as KeptEntry);
    return encrypt.apply(crypto.subtle, how);
  });
  expect(await device.queue.undo(device.ids[0] as string)).toBe(false);
  expect((await rowsOf(device))[0]?.sealed).toBe(entry?.sealed);
});

it("the browser refuses the turn once: the next time it asks again", async () => {
  const device = await deviceWith(0);
  const send = createSender({ queue: device.queue, turn: "send", post: async () => recorded });
  vi.spyOn(navigator.locks, "request").mockRejectedValueOnce(new Error("InvalidState"));
  await expect(send()).rejects.toThrow("InvalidState");
  expect((await send()).recorded).toHaveLength(1);
});
