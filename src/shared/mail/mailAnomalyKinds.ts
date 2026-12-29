// RF-CR-13, ADR-0062 §2: Google no longer honours the permission of the business Gmail (the password changed, the access was taken away, or six months without use). One per
// connection. Never the mailbox. Its look: backend/anomalies/mailLooks.ts.
import * as v from "valibot";
import { declareKind } from "@modules/anomalies/shared/declareKind";

export const mailAnomalyKinds = {
  mailCut: declareKind({
    id: "mailCut",
    seeWith: "anomalies.security",
    reviewWith: "anomalies.security",
    repeat: "once",
    data: v.object({}),
    title: "Google cortó el permiso para mandar correos",
    text: () => "No salen correos hasta conectar el Gmail del negocio de nuevo",
  }),
};
