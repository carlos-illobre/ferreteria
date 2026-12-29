// The contract of Anomalías (CU-03, RF-AN-02; ADR-0028 §3): what the client sends, checked by the server.
import * as v from "valibot";
import { textLimits } from "../bounds/textLimits";
import { idSchema } from "../bounds/idSchema";
import { anomalyChips } from "./anomalyChips";

const anomalyId = v.pipe(idSchema, v.nonEmpty());

// RF-AN-02: reviewed by the suggested way («main») or the other one; «Marcar revisada» is the main way of an
// anomaly without a one-tap resolution, and needs the comment. «Elegir otro» of a provisional product sends the
// product picked.
export const resolveAnomalySchema = v.object({
  id: anomalyId,
  way: v.picklist(["main", "other"]),
  comment: v.pipe(v.string(), v.trim(), v.maxLength(textLimits.anomalyComment)),
  productId: v.optional(v.pipe(idSchema, v.nonEmpty())),
  // RF-SC-16: the reasons the person had in sight (Anomaly.seen): if there are others, nothing is done.
  seen: v.optional(v.pipe(v.array(v.pipe(v.string(), v.maxLength(40))), v.maxLength(20))),
});

// RF-LP-02: «Pedir el lector nuevo» of a sheet no parser reads.
export const askParserSchema = v.object({ id: anomalyId });

// S5 SRV-10, RF-AN-01: GET /api/anomalies/anomalies, as the screen asks it: a kind's chip or all of them, the days
// back, with the reviewed ones («1») or only the open ones («0»), and the page to go on from (what the server answered
// as next). Left out: all kinds, every day, with the reviewed ones, the first page.
export const anomaliesQuerySchema = v.object({
  kind: v.optional(v.picklist(["all", ...anomalyChips])),
  since: v.optional(v.picklist(["all", "0", "1", "7"])),
  done: v.optional(v.picklist(["0", "1"])),
  after: v.optional(v.pipe(v.string(), v.maxLength(300))),
});
