// Sugerencias (CU-17, RF-EM-01..03; ADR-0028, ADR-0038): the list, a capture's upload, sending a report and
// changing its state; those two are audited (ADR-0050), the capture is a step of sending.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import { audit } from "@backend/app/audit";
import type { AppEnv } from "@backend/app/appEnv";
import { accountCap } from "@backend/app/accountCap";
import { saveFile } from "@backend/app/saveFile";
import { validBody } from "@modules/request-guard/server/validBody";
import { saveStateSchema, sendReportSchema } from "@shared/feedback/schemas";
import { securityLimits } from "@shared/security/securityLimits";
import { reportsOf } from "./reportsOf";
import { saveState } from "./saveState";
import { sendReport } from "./sendReport";

const report = ["feedback_report"];
const captures = {
  perHour: securityLimits.capturesPerAccountHour,
  perDay: securityLimits.capturesPerAccountDay,
};

export const routes = new Hono<AppEnv>()
  .get("/feedback", allow("feedback.manage"), async (c) => c.json(await reportsOf(c.var.db, c.var.clock())))
  // ADR-0038 §2: a capture already shrunk to WebP on the device; only WebP, larger than 100 KB only with session.
  .post("/shot", allow.signedIn, accountCap(captures), async (c) =>
    c.json({ file: await saveFile(c, ["webp"]) }),
  )
  .post(
    "/send",
    allow.signedIn,
    audit("feedback.sent", { edits: report }),
    accountCap({ perHour: securityLimits.reportsPerAccountHour }),
    async (c) => c.json(await sendReport(c, await validBody(c, sendReportSchema))),
  )
  .post("/state", allow("feedback.manage"), audit("feedback.stateChanged", { edits: report }), async (c) =>
    c.json(await saveState(c, await validBody(c, saveStateSchema))),
  );
