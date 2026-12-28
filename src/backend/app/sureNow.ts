// RNF-33: a date that has surely come, for what is deleted by its age and is lost for good (S4 SRV-15; CLK-3, CLK-7):
// the earliest the server's clock has said, plus the time that really passed since (machineUptime). A clock gone ahead,
// for however long, moves it no faster; back on time it is the clock's again; and it needs nobody using the app. A machine
// that was off for more than a day leaves it that much behind: things go later, never sooner. Null until this database
// has known its clock for as long as the thing is kept, clockKnownDays at most: a new or a restored one deletes nothing yet.
import type { Kysely, Selectable } from "kysely";
import { securityLimits } from "@shared/security/securityLimits";
import type { Database } from "@backend/db/schema";
import { machineUptime } from "./machineUptime";

const daySeconds = 24 * 60 * 60;
// Written again after these, or when the clock went back or the machine started: not on every request.
const writeSeconds = 600;

type SureClock = Selectable<Database["sure_clock"]>;

// Since it started, at least; and all that the clock says when it was off for up to a day (a restart).
const passedOver = (row: SureClock, now: Date, uptime: number): number => {
  const byClock = Math.floor((now.getTime() - Date.parse(row.seen_at)) / 1000);
  return byClock > uptime && byClock <= daySeconds ? byClock : uptime;
};

const read = (db: Kysely<Database>): Promise<SureClock | undefined> =>
  db.selectFrom("sure_clock").selectAll().executeTakeFirst();

const write = async (db: Kysely<Database>, row: SureClock): Promise<void> => {
  await db
    .insertInto("sure_clock")
    .values(row)
    .onConflict((conflict) => conflict.column("id").doUpdateSet(row))
    .execute();
};

const next = (row: SureClock, now: Date, uptime: number): { row: SureClock; isDue: boolean } => {
  const isRestarted = uptime < row.uptime_s;
  const passed = isRestarted ? passedOver(row, now, uptime) : uptime - row.uptime_s;
  const believed = Date.parse(row.sure_at) + passed * 1000;
  const sure = Math.min(now.getTime(), believed);
  return {
    row: {
      id: row.id,
      sure_at: new Date(sure).toISOString(),
      seen_at: now.toISOString(),
      uptime_s: uptime,
      known_s: row.known_s + passed,
    },
    isDue: isRestarted || sure < believed || passed >= writeSeconds,
  };
};

export const sureNow = async (db: Kysely<Database>, now: Date, keptDays: number): Promise<Date | null> => {
  const uptime = machineUptime.seconds();
  const kept = await read(db);
  const at = now.toISOString();
  const { row, isDue } = kept
    ? next(kept, now, uptime)
    : { row: { id: "clock", sure_at: at, seen_at: at, uptime_s: uptime, known_s: 0 }, isDue: true };
  if (isDue) await write(db, row);
  const neededDays = Math.min(keptDays, securityLimits.clockKnownDays);
  return row.known_s >= neededDays * daySeconds ? new Date(row.sure_at) : null;
};
