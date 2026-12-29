// RF-SC-15, RF-SC-16, RF-SC-18, RF-AN-03 (ADR-0060 §5): the anomalies of what was sold without internet, with what each
// stores. Amounts in pesos. The ones of a whole day count instead of opening one per sale. How Anomalías draws them:
// backend/anomalies/offlineLooks.ts.
import * as v from "valibot";
import { declareKind } from "@modules/anomalies/shared/declareKind";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { businessKind } from "./businessKind";

const dayKind = { ...businessKind, repeat: "count" } as const;

export const offlineAnomalyKinds = {
  // It could not be recorded by itself: reasons, the codes of why.
  offlineForReview: declareKind({
    ...businessKind,
    id: "offlineForReview",
    data: v.object({
      reviewId: v.string(),
      reasons: v.array(v.string()),
      doneAt: v.string(),
      // What was sold, one line each, as text.
      facts: v.array(v.tuple([v.string(), v.string()])),
    }),
    title: "Venta sin internet para revisar",
    text: () => "No se pudo registrar sola",
  }),
  // Recorded on a day that was over, or in a cash already closed.
  offlineLate: declareKind({
    ...dayKind,
    id: "offlineLate",
    data: v.object({ day: v.string(), isCashClosed: v.boolean() }),
    title: "Ventas sin internet que entraron después",
    text: ({ isCashClosed }) => (isCashClosed ? "La caja ya estaba cerrada" : "Son de otro día"),
  }),
  // The time is the device's, or had to be moved to a possible one.
  offlineTime: declareKind({
    ...dayKind,
    id: "offlineTime",
    data: v.object({ day: v.string() }),
    title: "Ventas sin internet con la hora sin confirmar",
    text: () => "La hora es la que dijo el dispositivo",
  }),
  // The total or the surcharge are not today's: recorded with what was charged.
  offlineTotal: declareKind({
    ...businessKind,
    id: "offlineTotal",
    data: v.object({
      charged: v.number(),
      expected: v.number(),
      // In %, the one it was charged with and today's.
      surcharge: v.number(),
      surchargeToday: v.number(),
      // Whether a change of the surcharge or the rounding explains it.
      isExplained: v.boolean(),
    }),
    title: "Venta sin internet con otro total",
    text: ({ charged, expected }) => `Se cobró ${formatMoney(charged)}, hoy sería ${formatMoney(expected)}`,
  }),
  // Places of a device that never arrived; null: too many to be real, somebody made a place up.
  offlineMissing: declareKind({
    ...businessKind,
    id: "offlineMissing",
    data: v.object({ missing: v.nullable(v.number()) }),
    title: "Faltan ventas hechas sin internet",
    text: ({ missing }) => (missing === null ? "No llegaron todas" : `No llegaron: ${missing}`),
  }),
};
