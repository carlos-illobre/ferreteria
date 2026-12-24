// The contract of Sugerencias (CU-17, RF-EM-01..03, ADR-0028 §3): what the client sends, checked by the server.
import * as v from "valibot";
import { textLimits } from "../bounds/textLimits";
import { boundedText } from "../bounds/boundedText";
import { idSchema } from "../bounds/idSchema";

export const reportKindSchema = v.picklist(["error", "idea"]);
// Pending, done or discarded.
export const reportStateSchema = v.picklist(["open", "done", "gone"]);

// RF-EM-01: the message is required; the captures are not. Each capture was uploaded first (POST
// /api/feedback/shot) and is sent by the name the server gave it: the hash of a WebP.
export const sendReportSchema = v.object({
  kind: reportKindSchema,
  message: boundedText(textLimits.report),
  from: v.pipe(v.string(), v.nonEmpty(), v.maxLength(200)),
  fromPath: v.nullable(v.pipe(v.string(), v.startsWith("/"), v.maxLength(500))),
  shots: v.pipe(
    v.array(
      v.object({
        name: v.pipe(v.string(), v.maxLength(200)),
        file: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}\.webp$/)),
      }),
    ),
    v.maxLength(20),
  ),
});

// RF-EM-03: anyone moves a report to any state.
export const saveStateSchema = v.object({ reportId: idSchema, state: reportStateSchema });
