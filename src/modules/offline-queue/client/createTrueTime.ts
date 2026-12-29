// ADR-0060 §6: what time it is on the server, without asking it: its last answer's time plus what passed since. Within a
// page that is measured by the browser's stopwatch, which nobody can change, unless the clock says that more went by (the
// device slept); from one page to the next (a reload), by
// the device's clock.
import type { DoneAt } from "../shared/types";
import type { TabValue } from "./keyKeeper";
import { readTab } from "./readTab";

export interface TrueTime {
  // The server answered, with its time.
  heard: (serverTime: Date) => void;
  now: () => DoneAt;
  // Since the last answer; Infinity when there was none, or it cannot be known.
  sinceHeard: () => number;
  // The server's time in its last answer; null: there was none.
  heardAt: () => Date | null;
  // Leaves what the next page starts from: with every operation, and as the page goes away.
  mark: () => void;
}

export interface TrueTimeSetup {
  clock: () => number;
  // performance.now
  stopwatch: () => number;
  kept: TabValue;
}

interface Mark {
  // The server's time then, whether it was sure, the device's clock and the last answer's time.
  server: number;
  isSure: boolean;
  clock: number;
  heard: number;
  // What the device's clock said when it answered.
  heardClock: number;
}

// How far clock and stopwatch may part before the time is no longer sure.
const toleranceMs = 2 * 60_000;
// A reload takes seconds: a longer jump from one page to the next cannot be told from a changed clock.
const reloadMaxMs = 5 * 60_000;

const isMark = ({ server, isSure, clock, heard, heardClock }: Partial<Mark>): boolean =>
  typeof isSure === "boolean" && [server, clock, heard, heardClock].every(Number.isFinite);

// The page starts from the mark of the one before.
const resumed = (mark: Mark, clock: number): Mark => {
  const passed = clock - mark.clock;
  const isSure = mark.isSure && passed >= 0 && passed <= reloadMaxMs;
  return { ...mark, server: mark.server + Math.max(0, passed), isSure, clock };
};

export const createTrueTime = ({ clock, stopwatch, kept }: TrueTimeSetup): TrueTime => {
  let started = stopwatch();
  const before = readTab<Mark>(kept, isMark);
  let from = before && resumed(before, clock());
  const current = (): Mark | null => {
    if (!from) return null;
    const byWatch = stopwatch() - started;
    const byClock = clock() - from.clock;
    const isSure = from.isSure && Math.abs(byClock - byWatch) <= toleranceMs;
    // Asleep, the stopwatch may stop: the longest counts (never less than what really passed).
    const passed = byClock - byWatch > toleranceMs ? byClock : byWatch;
    return { ...from, server: from.server + passed, isSure, clock: clock() };
  };
  return {
    heard: (serverTime) => {
      started = stopwatch();
      const server = serverTime.getTime();
      from = { server, isSure: true, clock: clock(), heard: server, heardClock: clock() };
      kept.write(JSON.stringify(from));
    },
    now: () => {
      const { server, isSure } = current() ?? { server: clock(), isSure: false };
      return { time: new Date(server).toISOString(), isSure, clock: new Date(clock()).toISOString() };
    },
    sinceHeard: () => {
      const mark = current();
      // A clock earlier than that answer cannot say how long ago it was.
      const isKnown = mark !== null && clock() >= mark.heardClock - toleranceMs;
      return isKnown ? mark.server - mark.heard : Infinity;
    },
    heardAt: () => (from ? new Date(from.heard) : null),
    mark: () => {
      const mark = current();
      if (mark) kept.write(JSON.stringify(mark));
    },
  };
};
