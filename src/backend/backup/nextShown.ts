// The next copy and the next restore test as «Copias de seguridad» shows them (CU-20 «ver el estado», RF-CF-09,
// RF-CF-12, ADR-0048 §6): what the timer reads, on the shop's clock («Hoy, 15:00»). One already due says now.
import type { Kysely } from "kysely";
import type { BackupEnvironment } from "@shared/backup/backupEnvironment";
import type { BackupData } from "@shared/backup/types";
import { whenText } from "@backend/app/whenText";
import type { Database } from "@backend/db/schema";
import { nextTasks, type NextTask } from "./nextTask";
import { timerInputs } from "./timerInputs";

export const nextShown = async (
  db: Kysely<Database>,
  { environment, now }: { environment: BackupEnvironment; now: Date },
): Promise<Pick<BackupData, "nextCopy" | "nextTest">> => {
  const { schedule, last } = await timerInputs(db, environment, now);
  const { copy, test } = nextTasks(schedule, { now, last });
  const textOf = ({ at }: NextTask): string => whenText(at > now ? at : now, now);
  return { nextCopy: copy ? textOf(copy) : null, nextTest: textOf(test) };
};
