// RNF-33: now, when the server's clock is sure enough to delete for good what is past its age (S4 SRV-15; CLK-3, CLK-7);
// null, when not. It is once it has gone without a jump for as long as the thing is kept, clockKnownDays at most: what a clock
// gone ahead makes look old has then really been there that long, but for what is kept for years. A jump is the clock and
// the machine's own seconds (machineUptime) not agreeing; a machine off for up to a day is none. So a new or a restored
// database, a clock put right or a machine off for days only wait, and nobody needs to use the application meanwhile.
import type { Kysely, Selectable } from "kysely";
import { securityLimits } from "@shared/security/securityLimits";
import type { Database } from "@backend/db/schema";
import { machineUptime } from "./machineUptime";

const daySeconds = 24 * 60 * 60;
// Written again after these, or when something jumped: not on every request.
const writeSeconds = 600;
const { clockKnownDays, clockToleranceMinutes } = securityLimits;

type SureClock = Selectable<Database["sure_clock"]>;

// The seconds without a jump up to now; 0 when it just jumped.
const steadySeconds = (saved: SureClock, now: Date): number => {
  const byClock = Math.floor((now.getTime() - Date.parse(saved.seen_at)) / 1000);
  const passed = machineUptime.since(saved);
  const mayBeOff = saved.boot_id === machineUptime.boot() ? 0 : daySeconds;
  const missing = byClock - passed;
  const tolerance = clockToleranceMinutes * 60;
  return missing < -tolerance || missing > Math.max(tolerance, mayBeOff)
    ? 0
    : saved.steady_s + Math.max(passed, byClock);
};

const write = async (db: Kysely<Database>, now: Date, steady_s: number): Promise<void> => {
  const row = {
    ...{ id: "clock", seen_at: now.toISOString(), steady_s },
    ...{ boot_id: machineUptime.boot(), uptime_s: machineUptime.seconds() },
  };
  await db
    .insertInto("sure_clock")
    .values(row)
    .onConflict((conflict) => conflict.column("id").doUpdateSet(row))
    .execute();
};

const isDue = (saved: SureClock, steady: number): boolean =>
  steady === 0 || steady >= saved.steady_s + writeSeconds;

export const sureNow = async (db: Kysely<Database>, now: Date, keptDays: number): Promise<Date | null> => {
  const saved = await db.selectFrom("sure_clock").selectAll().executeTakeFirst();
  const steady = saved ? steadySeconds(saved, now) : 0;
  if (!saved || isDue(saved, steady)) await write(db, now, steady);
  return steady >= Math.min(keptDays, clockKnownDays) * daySeconds ? now : null;
};
