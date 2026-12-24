// The anomaly of the activity record (RF-AU-13, RF-AN-03, RF-AN-04; ADR-0050 §5 and §6, ADR-0052 §6): the daily check
// of the whole chain found an entry that does not match, so someone changed the database outside the app. Only whoever
// holds «Anomalías de seguridad» sees and reviews it, and there is one per entry it stops matching from. Its look:
// backend/anomalies/auditLooks.ts.
import * as v from "valibot";
import { declareKind } from "@modules/anomalies/shared/declareKind";

export const auditAnomalyKinds = {
  auditChainBroken: declareKind({
    id: "auditChainBroken",
    seeWith: "anomalies.security",
    reviewWith: "anomalies.security",
    repeat: "once",
    // The seq of the first entry that does not match, and its instant (null when the last ones are missing).
    data: v.object({ seq: v.number(), at: v.nullable(v.string()) }),
    title: "Registro cambiado por fuera de la aplicación",
    text: ({ seq }) => `Desde la entrada ${seq} de Actividad`,
  }),
};
