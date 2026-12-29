// POST /api/offline/close (ADR-0060 §3, §5): the device has nothing left of its earlier sign-ins. A place that never arrived
// opens an anomaly: something was taken out of the device.
import type { Context } from "hono";
import { closeKeys } from "@modules/offline-queue/server/closeKeys";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { openAnomaly } from "@backend/app/openAnomaly";
import { signInOf } from "./signInOf";
import { ownTables } from "@modules/offline-queue/server/ownTables";

// More than anybody sells in a day: the place was made up, and the number says nothing.
const believable = 500;

export const closeEarlierKeys = async (
  c: Context<AppEnv>,
  keyIds: string[],
): Promise<Record<string, never>> => {
  const { db, session } = c.var;
  const now = c.var.clock();
  const { userId } = session;
  const missing = await closeKeys(ownTables(db), { userId, keyIds, signIn: signInOf(session), now });
  if (missing === 0) return {};
  const shown = missing <= believable ? missing : null;
  await openAnomaly(db, {
    ...{ type: "offlineMissing", data: { missing: shown } },
    ...{ key: keyIds.join(","), subject: `Del ${dayMonth(businessDay(now))}`, originId: null, userId, now },
  });
  return {};
};
