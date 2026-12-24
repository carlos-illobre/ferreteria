// What kept an action out of the activity record (S4 SRV-2 and SRV-10, RF-AU-01, RF-AN-03; ADR-0050 §4): an entry that
// could not be written, and an account that sends too many requests that change nothing. One per account and day, with
// what it asked for and how many times, for whoever holds «Anomalías de seguridad». Its look:
// backend/anomalies/auditTroubleLooks.ts.
import * as v from "valibot";
import { declareKind } from "@modules/anomalies/shared/declareKind";

const kind = { seeWith: "anomalies.security", reviewWith: "anomalies.security", repeat: "count" } as const;

// The declared routes, never an address with its ids, each once.
const data = v.object({ requests: v.array(v.object({ where: v.string(), times: v.number() })) });
const text = ({ requests }: v.InferOutput<typeof data>): string =>
  requests.map(({ where, times }) => `${where} (${times})`).join(", ");

export const auditTroubleKinds = {
  auditUnwritten: declareKind({
    ...kind,
    id: "auditUnwritten",
    data,
    title: "Una acción no quedó en Actividad",
    text,
  }),
  auditFlood: declareKind({
    ...kind,
    id: "auditFlood",
    data,
    title: "Demasiadas acciones que no cambiaron nada",
    text,
  }),
};
