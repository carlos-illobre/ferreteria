// Tests only (ADR-0046, RNF-33): a clock that has gone a year without a jump, as on a server that has been running; and
// the time that really passes, which a jump of the clock does not move.
import type { Kysely } from "kysely";
import { vi } from "vitest";
import type { Database } from "@backend/db/schema";
import { machineUptime } from "./machineUptime";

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
