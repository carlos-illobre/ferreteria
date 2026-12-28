// RF-CF-09, RNF-33: a floor under the backups' timer, whatever makes it ask: between two scheduled copies, or two tests, at
// least backupFloorMinutes really pass (machineUptime: not the clock, and also over a restart of the application). One
// that was already due when the last one ran is asked for again, not a new slot: it waits twice as much each time in a row,
// up to a day. One wait is normal (a copy made up for late, just before the next slot); two in a row are not, and go to
// Anomalías as any unexpected failure of the copies.
import type { Kysely, Selectable } from "kysely";
import { securityLimits } from "@shared/security/securityLimits";
import { machineUptime } from "@backend/app/machineUptime";
import { recordFailure, type FailureContext } from "@backend/app/recordFailure";
import type { Database } from "@backend/db/schema";

type Operation = "copy" | "test";

const daySeconds = 24 * 60 * 60;

const read = (db: Kysely<Database>, operation: Operation) =>
  db.selectFrom("backup_turn").selectAll().where("operation", "=", operation).executeTakeFirst();

const floorOf = (held: number): number =>
  Math.min(securityLimits.backupFloorMinutes * 60 * 2 ** Math.max(0, held - 1), daySeconds);

// The milliseconds one that has been due for so many seconds still has to wait; 0: it may run.
const waitMs = async (db: Kysely<Database>, operation: Operation, dueSeconds: number): Promise<number> => {
  const turn = await read(db, operation);
  if (!turn) return 0;
  const passed = machineUptime.since(turn);
  const left = floorOf(dueSeconds >= passed ? turn.held : 0) - passed;
  if (left <= 0) return 0;
  await db.updateTable("backup_turn").set({ is_waiting: 1 }).where("operation", "=", operation).execute();
  return left * 1000;
};

const tooMany = (operation: Operation, held: number): Error =>
  new Error(
    `The timer asked for a ${operation} too soon after the last one, ${held} times in a row: it waits longer.`,
  );

// It waited and ran as soon as it could; one that waited and was then not due until much later is no other in a row.
const isInARow = (turn: Selectable<Database["backup_turn"]>): boolean =>
  turn.is_waiting === 1 &&
  machineUptime.since(turn) < floorOf(turn.held) + securityLimits.backupTimerRetryMinutes * 60;

// This one runs.
const take = async (context: FailureContext, operation: Operation): Promise<void> => {
  const { db } = context;
  const last = await read(db, operation);
  const held = last && isInARow(last) ? last.held + 1 : 0;
  const turn = {
    ...{ operation, is_waiting: 0 as const, held },
    ...{ boot_id: machineUptime.boot(), uptime_s: machineUptime.seconds() },
  };
  await db
    .insertInto("backup_turn")
    .values(turn)
    .onConflict((conflict) => conflict.column("operation").doUpdateSet(turn))
    .execute();
  if (held < 2) return;
  const error = tooMany(operation, held);
  console.error(error);
  await recordFailure(context, { where: "copias de seguridad", error });
};

export const backupTurns = { waitMs, take };
