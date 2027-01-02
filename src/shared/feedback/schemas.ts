// The contract of Sugerencias (CU-17, RF-EM-01..08, ADR-0028 §3): what the client sends, checked by the server.
import * as v from "valibot";
import { textLimits } from "../bounds/textLimits";
import { boundedText } from "../bounds/boundedText";
import { idSchema } from "../bounds/idSchema";
import { securityLimits } from "../security/securityLimits";

export const reportKindSchema = v.picklist(["error", "idea"]);
// Pending, done or discarded.
export const reportStateSchema = v.picklist(["open", "done", "gone"]);

// Each capture was uploaded first (POST /api/feedback/shot) and is sent by the name the server gave it: the hash of a WebP.
const sentShotsSchema = v.pipe(
  v.array(
    v.object({
      name: v.pipe(v.string(), v.maxLength(200)),
      file: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}\.webp$/)),
    }),
  ),
  v.maxLength(securityLimits.capturesPerReport),
);

// RF-EM-01: the message is required; the captures are not.
export const sendReportSchema = v.object({
  kind: reportKindSchema,
  message: boundedText(textLimits.report),
  from: v.pipe(v.string(), v.nonEmpty(), v.maxLength(200)),
  fromPath: v.nullable(v.pipe(v.string(), v.startsWith("/"), v.maxLength(500))),
  shots: sentShotsSchema,
});

// RF-EM-03: who reviews them moves a report to any state.
export const saveStateSchema = v.object({ reportId: idSchema, state: reportStateSchema });

// RF-EM-06: the report as it stays; version, the one it was read with.
export const editReportSchema = v.object({
  reportId: idSchema,
  version: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000)),
  kind: reportKindSchema,
  message: boundedText(textLimits.report),
  shots: sentShotsSchema,
});

// RF-EM-05: a comment, a new one or its author's correction.
export const addCommentSchema = v.object({
  reportId: idSchema,
  text: boundedText(textLimits.reportComment),
});
export const editCommentSchema = v.object({
  commentId: idSchema,
  text: boundedText(textLimits.reportComment),
});
export const deleteCommentSchema = v.object({ commentId: idSchema });

// RF-EM-08: the person has the report on screen.
export const seeReportSchema = v.object({ reportId: idSchema });
