// ADR-0060 §5 (RF-SC-18): when it was done, between what the server knows: not before the key was given nor before the last
// one recorded with it, not after now. The device's word outside of that is not taken; moved by a moment, which is what
// two clocks compared over a network may differ, it is still exact.
import type { DoneAt } from "../shared/types";
import type { OfflineQueueTables } from "./tables";

export interface BoundedTime {
  doneAt: Date;
  isExact: boolean;
}

const momentMs = 60_000;

export const boundedTime = (
  said: DoneAt | null,
  key: Pick<OfflineQueueTables["offline_key"], "created_at" | "last_done_at">,
  now: Date,
): BoundedTime => {
  const from = Date.parse(key.last_done_at ?? key.created_at);
  const time = said ? Date.parse(said.time) : now.getTime();
  const bounded = Math.min(Math.max(time, from), Math.max(now.getTime(), from));
  const isExact = Boolean(said?.isSure) && Math.abs(bounded - time) <= momentMs;
  return { doneAt: new Date(bounded), isExact };
};
