// ADR-0060 §6: what time it is on the server, without asking it: its last answer's time plus what passed since. Within a
// page that is measured by the browser's stopwatch, which nobody can change; from one page to the next (a reload), by
// the device's clock.
import type { DoneAt } from "../shared/types";
import type { TabValue } from "./keyKeeper";
import { readTab } from "./readTab";

export interface TrueTime {
  // The server answered, with its time.
  heard: (serverTime: Date) => void;
  now: () => DoneAt;
  // Since the last answer; Infinity when there was none.
  sinceHeard: () => number;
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
}

// How far clock and stopwatch may part before the time is no longer sure.
const toleranceMs = 2 * 60_000;
// A reload takes seconds: a longer jump from one page to the next cannot be told from a changed clock.
const reloadMaxMs = 5 * 60_000;

const isMark = ({ server, isSure, clock, heard }: Partial<Mark>): boolean =>
  typeof isSure === "boolean" && [server, clock, heard].every(Number.isFinite);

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
    const passed = stopwatch() - started;
    const isSure = from.isSure && Math.abs(clock() - from.clock - passed) <= toleranceMs;
    return { ...from, server: from.server + passed, isSure, clock: clock() };
  };
  return {
    heard: (serverTime) => {
      started = stopwatch();
      const server = serverTime.getTime();
      from = { server, isSure: true, clock: clock(), heard: server };
      kept.write(JSON.stringify(from));
    },
    now: () => {
      const { server, isSure } = current() ?? { server: clock(), isSure: false };
      return { time: new Date(server).toISOString(), isSure, clock: new Date(clock()).toISOString() };
    },
    sinceHeard: () => {
      const mark = current();
      return mark ? mark.server - mark.heard : Infinity;
    },
    mark: () => {
      const mark = current();
      if (mark) kept.write(JSON.stringify(mark));
    },
  };
};
