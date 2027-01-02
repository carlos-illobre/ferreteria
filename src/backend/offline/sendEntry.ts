// POST /api/offline/send (CU-25, RF-SC-13, RF-SC-17, ADR-0060 §4, §5): one entry the device kept. Actividad says when it was
// done, as the server left it (RF-SC-19); every device hears that the products changed, when
// something was recorded.
import type { Context } from "hono";
import * as v from "valibot";
import { takeEntry } from "@modules/offline-queue/server/takeEntry";
import type { QueueAnswer, SealedEntry } from "@modules/offline-queue/shared/types";
import type { AppEnv } from "@backend/app/appEnv";
import { catalogVersion } from "@backend/app/catalogVersion";
import { events } from "@backend/app/events";
import { offlineSetup } from "@backend/app/offlineSetup";

const doneSchema = v.object({ doneAt: v.string() });

export const sendEntry = async (c: Context<AppEnv>, entry: SealedEntry): Promise<QueueAnswer> => {
  const { db, session } = c.var;
  const before = await catalogVersion(db);
  const answer = await takeEntry(db, offlineSetup, {
    ...{ entry, userId: session.userId, now: c.var.clock() },
    // RF-SC-25, RF-SC-36: they may take out another person's that will never go in.
    mayTakeOut: c.var.permissions.has("anomalies.resolve"),
  });
  const done = v.safeParse(doneSchema, answer.answer);
  if (!done.success) return answer;
  c.set("actedAt", done.output.doneAt);
  const version = await catalogVersion(db);
  // Not for one that had arrived before, or that waits for a review.
  if (version === before) return answer;
  events.sendAll("catalogChanged", { version });
  events.sendAll("saleRecorded", {});
  return answer;
};
