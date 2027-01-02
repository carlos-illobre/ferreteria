// Tests only (ADR-0046, RNF-33): a clock that has gone a year without a jump, as on a server that has been running; and
// the time that really passes, which a jump of the clock does not move.
import type { Kysely } from "kysely";
import { vi } from "vitest";
import type { Database } from "@backend/db/schema";
import { machineUptime } from "./machineUptime";
import type { TestApp } from "./testApp";

export const knownClock = async (db: Pick<Kysely<Database>, "insertInto">, now: string): Promise<void> => {
  const row = {
    ...{ id: "clock", seen_at: now, steady_s: 365 * 24 * 60 * 60 },
    ...{ boot_id: machineUptime.boot(), uptime_s: machineUptime.seconds() },
  };
  await db
    .insertInto("sure_clock")
    .values(row)
    .onConflict((conflict) => conflict.column("id").doUpdateSet(row))
    .execute();
};

// The machine's seconds, moved by hand; vi.restoreAllMocks gives the real ones back.
export const realTime = (): { pass: (hours: number) => void; restartMachine: () => void } => {
  let seconds = 1_000_000;
  let boots = 0;
  vi.spyOn(machineUptime, "seconds").mockImplementation(() => seconds);
  vi.spyOn(machineUptime, "boot").mockImplementation(() => `boot-${boots}`);
  return {
    pass: (hours) => void (seconds += hours * 60 * 60),
    restartMachine: () => {
      boots += 1;
      seconds = 60;
    },
  };
};

// Days that really go by: the clock of the app moves and the machine's seconds with it, so it never jumps (RNF-33).
// vi.restoreAllMocks gives the real ones back.
export const daysGoBy = (app: Pick<TestApp, "setNow">, start: string): ((instant: string) => void) => {
  const day = 24 * 60 * 60;
  let seconds = day;
  vi.spyOn(machineUptime, "seconds").mockImplementation(() => seconds);
  return (instant) => {
    seconds = day + (Date.parse(instant) - Date.parse(start)) / 1000;
    app.setNow(instant);
  };
};
