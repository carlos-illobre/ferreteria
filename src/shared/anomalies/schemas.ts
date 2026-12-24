// The contract of Anomalías (CU-03, RF-AN-02; ADR-0028 §3): what the client sends, checked by the server.
import * as v from "valibot";
import { textLimits } from "../bounds/textLimits";
import { idSchema } from "../bounds/idSchema";

const anomalyId = v.pipe(idSchema, v.nonEmpty());

// RF-AN-02: reviewed by the suggested way («main») or the other one; «Marcar revisada» is the main way of an
// anomaly without a one-tap resolution, and needs the comment. «Elegir otro» of a provisional product sends the
// product picked.
export const resolveAnomalySchema = v.object({
  id: anomalyId,
  way: v.picklist(["main", "other"]),
  comment: v.pipe(v.string(), v.trim(), v.maxLength(textLimits.anomalyComment)),
  productId: v.optional(v.pipe(idSchema, v.nonEmpty())),
});

// RF-LP-02: «Pedir el lector nuevo» of a sheet no parser reads.
export const askParserSchema = v.object({ id: anomalyId });
