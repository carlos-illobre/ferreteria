// The module's tests on their own: a browser's database, a tab, clocks and turns, invented.
import "fake-indexeddb/auto";
import { base64url } from "../shared/base64url";
import type { DeviceKey, Operation } from "../shared/types";
import { createKeyKeeper, type KeyKeeper, type TabValue } from "./keyKeeper";
import { createQueue, type Queue } from "./createQueue";
import { openQueueDb } from "./queueDb";

export const tabValue = (): TabValue => {
  let kept: string | null = null;
  return { read: () => kept, write: (value) => void (kept = value) };
};

export const deviceKey = (id: string): DeviceKey => ({
  id,
  secret: base64url.encode(crypto.getRandomValues(new Uint8Array(32))),
});

export const operation = (kind = "note", data: unknown = { text: "one" }): Operation => ({
  id: crypto.randomUUID(),
  kind,
  version: 1,
  doneAt: { time: "2026-12-28T13:40:00.000Z", isSure: true, clock: "2026-12-28T13:40:00.000Z" },
  data,
});

export interface TestDevice {
  name: string;
  db: IDBDatabase;
  tab: TabValue;
  keeper: KeyKeeper;
  queue: Queue;
  clock: { now: number };
}

// A device with nothing in it, or another tab of the one named.
export const testDevice = async (name: string = crypto.randomUUID()): Promise<TestDevice> => {
  const db = await openQueueDb(name);
  const tab = tabValue();
  const keeper = createKeyKeeper(db, tab);
  const clock = { now: 1_000_000 };
  const queue = createQueue({ db, key: keeper.read, now: () => clock.now });
  return { name, db, tab, keeper, queue, clock };
};

// navigator.locks: one holder at a time; with ifAvailable, whoever finds it taken gets null.
export const fakeLocks = (): Pick<LockManager, "request"> => {
  const taken = new Set<string>();
  const request = async (
    name: string,
    _: LockOptions,
    run: (lock: Lock | null) => Promise<unknown>,
  ): Promise<unknown> => {
    if (taken.has(name)) return run(null);
    taken.add(name);
    try {
      return await run({ name, mode: "exclusive" });
    } finally {
      taken.delete(name);
    }
  };
  return { request } as unknown as Pick<LockManager, "request">;
};
