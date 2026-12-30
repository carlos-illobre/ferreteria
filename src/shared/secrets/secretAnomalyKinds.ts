// RF-CF-27, ADR-0049 §3.7: a service's key about to expire, or expired. Seen and reviewed with secrets.manage: only who can
// replace it. One per key's day and stage (30 days before, 7, past), so each brings it up again, also once reviewed; it closes by itself when
// the key changes. Never the key. Its look: backend/anomalies/secretLooks.ts.
import * as v from "valibot";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { declareKind } from "@modules/anomalies/shared/declareKind";
import { secretCatalog, secretIds } from "./secretCatalog";

export const secretAnomalyKinds = {
  keyExpiring: declareKind({
    id: "keyExpiring",
    seeWith: "secrets.manage",
    reviewWith: "secrets.manage",
    repeat: "once",
    data: v.object({
      secret: v.picklist(secretIds),
      day: v.pipe(v.string(), v.isoDate()),
      isPast: v.boolean(),
    }),
    title: "Clave por vencer",
    text: ({ secret, day, isPast }) =>
      `${isPast ? "Venció" : "Vence"} ${secretCatalog[secret].name}: ${dayMonthYear(day)}`,
  }),
};
