// RF-GE-07, ADR-0026 §2: POST /api/reading/discard: the user left the screen without confirming the reading,
// so its photo is deleted (a photo waiting to be an example too, RF-GE-10); only with the permission of the screen
// that read it (ADR-0047 §3). Confirming is the feature's save action, which calls confirmReading itself.
// RF-GE-10, ADR-0052 §2: GET /api/reading/example/<id>: the photo of a kept example, only with params.edit (whoever
// checks them in Administración); and POST /api/reading/deleteExamples, with the same one, deletes them all.
import { readFile } from "node:fs/promises";
import { Hono } from "hono";
import * as v from "valibot";
import { accessSetup, allow } from "@backend/app/access";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { audit, auditSummary } from "@backend/app/audit";
import { requirePermission } from "@modules/access/server/requirePermission";
import { discardReadingSchema } from "@shared/reading/discardReadingSchema";
import { deleteExamples } from "./deleteExamples";
import { dropExample } from "./dropExample";
import { endReading } from "./endReading";
import { examplePhoto } from "./examplePhoto";
import { kindOfReading } from "./kindOfReading";
import { readerPermissions } from "./readerPermissions";

export const routes = new Hono<AppEnv>()
  .post(
    "/discard",
    allow.anyOf(...Object.values(readerPermissions)),
    audit("reading.discarded"),
    async (c) => {
      const body = v.safeParse(discardReadingSchema, await c.req.json().catch(() => null));
      if (!body.success) throw new ApiError(400, "invalid_body", "The reading to discard is missing.");
      const { readingId } = body.output;
      const kind = await kindOfReading(c.var.db, readingId);
      if (kind)
        requirePermission(
          accessSetup,
          { userId: c.var.session.userId, permissions: c.var.permissions },
          readerPermissions[kind],
        );
      await endReading(c.var.db, c.var.filesDir, {
        readingId,
        isCorrected: false,
        isDiscarded: true,
      });
      await dropExample(c.var.db, c.var.filesDir, readingId);
      return c.json({});
    },
  )
  .post("/deleteExamples", allow("params.edit"), audit("reading.examplesDeleted"), async (c) => {
    const deleted = await deleteExamples(c.var.db, c.var.filesDir);
    // None left: another person did it first.
    if (deleted === 0) auditSummary({ rejected: "file_not_found" });
    return c.json({});
  })
  .get("/example/:id", allow("params.edit"), async (c) => {
    const id = c.req.param("id");
    const kept = await c.var.db
      .selectFrom("ai_example")
      .select("id")
      .where("id", "=", id)
      .where("answer", "is not", null)
      .executeTakeFirst();
    if (!kept) throw new ApiError(404, "file_not_found", "The example does not exist.");
    return c.body(await readFile(examplePhoto(c.var.filesDir, kept.id)), 200, {
      "Content-Type": "image/webp",
    });
  });
