// Sugerencias (CU-17, RF-EM-01..03; ADR-0028, ADR-0038): the list, a capture's upload, sending a report and
// changing its state.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { saveFile } from "@backend/app/saveFile";
import { validBody } from "@modules/request-guard/server/validBody";
import { saveStateSchema, sendReportSchema } from "@shared/feedback/schemas";
import { reportsOf } from "./reportsOf";
import { saveState } from "./saveState";
import { sendReport } from "./sendReport";

export const routes = new Hono<AppEnv>()
  .get("/feedback", allow("feedback.manage"), async (c) => c.json(await reportsOf(c.var.db, c.var.clock())))
  // ADR-0038 §2: a capture already shrunk to WebP on the device; only WebP, larger than 100 KB only with session.
  .post("/shot", allow.signedIn, async (c) => c.json({ file: await saveFile(c, ["webp"]) }))
  .post("/send", allow.signedIn, async (c) =>
    c.json(await sendReport(c, await validBody(c, sendReportSchema))),
  )
  .post("/state", allow("feedback.manage"), async (c) =>
    c.json(await saveState(c, await validBody(c, saveStateSchema))),
  );
