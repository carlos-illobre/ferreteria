// RF-GE-07, ADR-0026 §2: POST /api/reading/discard: the user left the screen without confirming the reading,
// so its photo is deleted. Confirming is the feature's save action, which calls endReading itself.
import { Hono } from "hono";
import * as v from "valibot";
import { ApiError } from "@backend/app/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { discardReadingSchema } from "@shared/reading/discardReadingSchema";
import { endReading } from "./endReading";

export const routes = new Hono<AppEnv>().post("/discard", async (c) => {
  const body = v.safeParse(discardReadingSchema, await c.req.json().catch(() => null));
  if (!body.success) throw new ApiError(400, "invalid_body", "The reading to discard is missing.");
  await endReading(c.var.db, c.var.filesDir, { readingId: body.output.readingId, isCorrected: false });
  return c.json({});
});
