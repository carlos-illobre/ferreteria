// RNF-33: now, when the server's clock is sure enough to delete for good what is past its age (S4 SRV-15; CLK-3, CLK-7);
// null, when not. It is once it has gone without a jump for as long as the thing is kept, clockKnownDays at most: what a clock
// gone ahead makes look old has then really been there that long, but for what is kept for years. A jump is the clock and
// the machine's own seconds (machineUptime) not agreeing; a machine off for up to a day is none. So a new or a restored
// database, a clock put right or a machine off for days only wait, and nobody needs to use the application meanwhile. A
// jump of a day or more is told in Anomalías.
import type { Kysely, Selectable } from "kysely";
import { securityLimits } from "@shared/security/securityLimits";
import type { Database } from "@backend/db/schema";
import { machineUptime } from "./machineUptime";
import { recordFailure } from "./recordFailure";

const daySeconds = 24 * 60 * 60;
// Written again after these, or when something jumped: not on every request.
const writeSeconds = 600;
const { clockKnownDays, clockToleranceMinutes } = securityLimits;

type SureClock = Selectable<Database["sure_clock"]>;

interface Reading {
  // Without a jump up to now; 0 when it just jumped.
  steady: number;
  // How far the clock went from the time that passed.
  jump: number;
}

const readingOf = (saved: SureClock, now: Date): Reading => {
  const byClock = Math.floor((now.getTime() - Date.parse(saved.seen_at)) / 1000);
  const passed = machineUptime.since(saved);
  const mayBeOff = saved.boot_id === machineUptime.boot() ? 0 : daySeconds;
  const jump = byClock - passed;
  const tolerance = clockToleranceMinutes * 60;
  return jump < -tolerance || jump > Math.max(tolerance, mayBeOff)
    ? { steady: 0, jump }
    : { steady: saved.steady_s + Math.max(passed, byClock), jump: 0 };
};

const rowOf = (now: Date, steady_s: number): Omit<SureClock, "jumped_at"> => ({
  ...{ id: "clock", seen_at: now.toISOString(), steady_s },
  ...{ boot_id: machineUptime.boot(), uptime_s: machineUptime.seconds() },
});

// Told once, by the request that wrote it: left alone for clockKnownDays, it would delete before its time.
const tellJump = async (db: Kysely<Database>, now: Date, jump: number): Promise<void> => {
  const days = Math.floor(Math.abs(jump) / daySeconds);
  if (days === 0) return;
  const error = new Error(
    `The server's clock went ${days} days ${jump > 0 ? "ahead of" : "behind"} the time that passed. Check its date.`,
  );
  console.error(error);
  await recordFailure({ db, clock: () => now }, { where: "tarea del día: reloj del servidor", error });
};

const isDue = (saved: SureClock, { steady }: Reading): boolean =>
  steady === 0 || steady >= saved.steady_s + writeSeconds;

const readClock = async (db: Kysely<Database>, now: Date): Promise<number> => {
  const saved = await db.selectFrom("sure_clock").selectAll().executeTakeFirst();
  if (!saved) {
    await db
      .insertInto("sure_clock")
      .values(rowOf(now, 0))
      .onConflict((conflict) => conflict.doNothing())
      .execute();
    return 0;
  }
  const reading = readingOf(saved, now);
  if (!isDue(saved, reading)) return reading.steady;
  const { numUpdatedRows } = await db
    .updateTable("sure_clock")
    .set({ ...rowOf(now, reading.steady), ...(reading.jump !== 0 && { jumped_at: now.toISOString() }) })
    .where("seen_at", "=", saved.seen_at)
    .executeTakeFirstOrThrow();
  if (numUpdatedRows > 0n) await tellJump(db, now, reading.jump);
  return reading.steady;
};

export const sureNow = async (db: Kysely<Database>, now: Date, keptDays: number): Promise<Date | null> =>
  (await readClock(db, now)) >= Math.min(keptDays, clockKnownDays) * daySeconds ? now : null;
