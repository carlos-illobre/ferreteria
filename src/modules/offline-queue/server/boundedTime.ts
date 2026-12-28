// ADR-0060 §5 (RF-SC-18): when it was done, between what the server knows: not before the key was given nor before the last
// one recorded with it, not after now. The device's word outside of that is not taken; moved by a moment, which is what
// two clocks compared over a network may differ, it is still exact.
import type { DoneAt } from "../shared/types";
import type { OfflineQueueTables } from "./tables";

export interface BoundedTime {
  doneAt: Date;
  isExact: boolean;
}

type Key = Pick<OfflineQueueTables["offline_key"], "created_at" | "last_done_at">;

// What was written while the server's clock was ahead says nothing: it would leave everything after it in the future.
const earliestOf = ({ created_at, last_done_at }: Key, now: Date): number =>
  Math.max(
    0,
    ...[created_at, last_done_at ?? created_at].map(Date.parse).filter((time) => time <= now.getTime()),
  );

const momentMs = 60_000;

export const boundedTime = (said: DoneAt | null, key: Key, now: Date): BoundedTime => {
  const time = said ? Date.parse(said.time) : now.getTime();
  const bounded = Math.min(Math.max(time, earliestOf(key, now)), now.getTime());
  const isExact = Boolean(said?.isSure) && Math.abs(bounded - time) <= momentMs;
  return { doneAt: new Date(bounded), isExact };
};
