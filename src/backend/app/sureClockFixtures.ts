// Tests only (ADR-0046, RNF-33): a database that has known its clock for a year, as on a server that has been running; and
// the time that really passes, which a jump of the clock does not move.
import type { Kysely } from "kysely";
import { vi } from "vitest";
import type { Database } from "@backend/db/schema";
import { machineUptime } from "./machineUptime";

export const knownClock = async (db: Pick<Kysely<Database>, "insertInto">, now: string): Promise<void> => {
  const row = {
    ...{ id: "clock", sure_at: now, seen_at: now, known_s: 365 * 24 * 60 * 60 },
    uptime_s: machineUptime.seconds(),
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
  vi.spyOn(machineUptime, "seconds").mockImplementation(() => seconds);
  return {
    pass: (hours) => void (seconds += hours * 60 * 60),
    restartMachine: () => void (seconds = 60),
  };
};
