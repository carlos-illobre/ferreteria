// Sugerencias (CU-17, RF-EM-01..08; ADR-0028, ADR-0038): the list (without «Sugerencias», only the person's own), a
// capture's upload, sending a report, changing its state, editing it and its comments; those are audited (ADR-0050); the
// capture is a step of sending, and seeing a report only notes that it was seen.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import { audit } from "@backend/app/audit";
import type { AppEnv } from "@backend/app/appEnv";
import { accountCap } from "@backend/app/accountCap";
import { saveFile } from "@backend/app/saveFile";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  addCommentSchema,
  deleteCommentSchema,
  editCommentSchema,
  editReportSchema,
  saveStateSchema,
  seeReportSchema,
  sendReportSchema,
} from "@shared/feedback/schemas";
import { securityLimits } from "@shared/security/securityLimits";
import { addComment, deleteComment, editComment } from "./comments";
import { editReport } from "./editReport";
import { reportsOf } from "./reportsOf";
import { saveState } from "./saveState";
import { seeReport } from "./seeReport";
import { sendReport } from "./sendReport";
import { shotUploads } from "./shotUploads";

const report = ["feedback_report"];
const comment = ["feedback_comment"];
const captures = {
  perHour: securityLimits.capturesPerAccountHour,
  perDay: securityLimits.capturesPerAccountDay,
};
const edits = { perHour: securityLimits.savesPerAccountHour };

export const routes = new Hono<AppEnv>()
  .get("/feedback", allow.signedIn, async (c) => {
    const isOnlyOwn = !c.var.permissions.has("feedback.manage");
    const { userId } = c.var.session;
    return c.json(await reportsOf(c.var.db, { now: c.var.clock(), userId, isOnlyOwn }));
  })
  // ADR-0038 §2: a capture already shrunk to WebP on the device; only WebP, larger than 100 KB only with session.
  .post("/shot", allow.signedIn, accountCap(captures), async (c) =>
    c.json({ file: shotUploads.note(c, await saveFile(c, ["webp"])) }),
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
  )
  .post("/seen", allow.signedIn, async (c) =>
    c.json(await seeReport(c, (await validBody(c, seeReportSchema)).reportId)),
  )
  .post(
    "/edit",
    allow.signedIn,
    audit("feedback.edited", { edits: [...report, "feedback_edit"] }),
    accountCap(edits),
    async (c) => c.json(await editReport(c, await validBody(c, editReportSchema))),
  )
  .post(
    "/comment",
    allow.signedIn,
    audit("feedback.commented", { edits: comment }),
    accountCap({ perHour: securityLimits.commentsPerAccountHour }),
    async (c) => c.json(await addComment(c, await validBody(c, addCommentSchema))),
  )
  .post(
    "/editComment",
    allow.signedIn,
    audit("feedback.commentEdited", { edits: comment }),
    accountCap(edits),
    async (c) => c.json(await editComment(c, await validBody(c, editCommentSchema))),
  )
  .post(
    "/deleteComment",
    allow.signedIn,
    audit("feedback.commentDeleted", { edits: comment }),
    accountCap(edits),
    async (c) => c.json(await deleteComment(c, (await validBody(c, deleteCommentSchema)).commentId)),
  );
