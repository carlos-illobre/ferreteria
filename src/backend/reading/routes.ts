// RF-GE-07, ADR-0026 §2: POST /api/reading/discard: the user left the screen without confirming the reading,
// so its photo is deleted; only with the permission of the screen that read it (ADR-0047 §3). Confirming is the
// feature's save action, which calls endReading itself.
import { Hono } from "hono";
import * as v from "valibot";
import { allow } from "@backend/app/access";
import { ApiError } from "@backend/app/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { requirePermission } from "@modules/access/server/requirePermission";
import { discardReadingSchema } from "@shared/reading/discardReadingSchema";
import { endReading } from "./endReading";
import { readerPermissions } from "./readerPermissions";

export const routes = new Hono<AppEnv>().post(
  "/discard",
  allow.anyOf(...Object.values(readerPermissions)),
  async (c) => {
    const body = v.safeParse(discardReadingSchema, await c.req.json().catch(() => null));
    if (!body.success) throw new ApiError(400, "invalid_body", "The reading to discard is missing.");
    const { readingId } = body.output;
    const reading = await c.var.db
      .selectFrom("ai_reading")
      .select("kind")
      .where("id", "=", readingId)
      .executeTakeFirst();
    if (reading)
      requirePermission(
        { userId: c.var.session.userId, permissions: c.var.permissions },
        readerPermissions[reading.kind],
      );
    await endReading(c.var.db, c.var.filesDir, { readingId, isCorrected: false });
    return c.json({});
  },
);
