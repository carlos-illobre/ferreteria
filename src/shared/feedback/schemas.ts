// The contract of Sugerencias (CU-17, RF-EM-01..03, ADR-0028 §3): what the client sends, checked by the server.
import * as v from "valibot";

export const reportKindSchema = v.picklist(["error", "idea"]);
// Pending, done or discarded.
export const reportStateSchema = v.picklist(["open", "done", "gone"]);

// RF-EM-01: the message is required; the captures are not. Each capture was uploaded first (POST
// /api/feedback/shot) and is sent by the name the server gave it: the hash of a WebP.
export const sendReportSchema = v.object({
  kind: reportKindSchema,
  message: v.pipe(v.string(), v.trim(), v.nonEmpty()),
  from: v.pipe(v.string(), v.nonEmpty()),
  fromPath: v.nullable(v.pipe(v.string(), v.startsWith("/"))),
  shots: v.array(v.object({ name: v.string(), file: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}\.webp$/)) })),
});

// RF-EM-03: anyone moves a report to any state.
export const saveStateSchema = v.object({ reportId: v.string(), state: reportStateSchema });
