// S4 SRV-2 and SRV-10, ADR-0050 §4: how what kept an action out of Actividad shows: an entry that could not be written
// and an account with too many requests that changed nothing, each with who and what they asked for; only marked
// reviewed.
import { auditTroubleKinds as kinds } from "@shared/audit/auditTroubleKinds";
import type { AnomalyData, AnomalyType } from "@shared/anomalies/types";
import { securityLimits } from "@shared/security/securityLimits";
import { count } from "./anomalyFigures";
import { parsed, reviewOnly, type Look } from "./anomalyLook";
import { requestWords } from "./requestWords";

type Requests = AnomalyData<"auditFlood">["requests"];

const look = { kind: "security", alt: "Ver las cuentas", origin: "/admin" } as const;

// «Cobrar una venta (2) · Dar un rol (1)».
const askedText = (requests: Requests): string => {
  const times = new Map<string, number>();
  for (const { where, times: more } of requests) {
    const words = requestWords(where);
    times.set(words, (times.get(words) ?? 0) + more);
  }
  return [...times]
    .map(([words, sum]) => `${words.charAt(0).toUpperCase()}${words.slice(1)} (${count(sum)})`)
    .join(" · ");
};

const auditUnwritten: Look = ({ data, who, times, on }) => {
  const facts = parsed(kinds.auditUnwritten.data, data);
  const { title } = kinds.auditUnwritten;
  return reviewOnly(
    { ...look, title, what: `${who} · ${count(times)} ${on}` },
    facts && {
      type: "facts",
      note: "No se pudo anotar en Actividad lo que hizo esta cuenta. Si la acción cambió algo, el cambio quedó hecho. Suele pasar por falta de lugar en el servidor: avisale a quien lo administra.",
      facts: [
        ["Cuenta", who],
        ["Qué hizo", askedText(facts.requests)],
      ],
    },
  );
};

const auditFlood: Look = ({ data, who, times, on }) => {
  const facts = parsed(kinds.auditFlood.data, data);
  const { title } = kinds.auditFlood;
  const limit = securityLimits.auditEmptyPerHour;
  return reviewOnly(
    { ...look, title, what: `${who} · ${count(times)} ${on}` },
    facts && {
      type: "facts",
      note: `Una cuenta mandó más de ${limit} pedidos en una hora que se rechazaron o no cambiaron nada, y los de más no están en Actividad. Puede ser una pantalla rota en ese dispositivo, o alguien queriendo tapar otra cosa. Lo que sí cambió algo está todo en Actividad.`,
      facts: [
        ["Cuenta", who],
        ["Tope por hora", `${limit} pedidos`],
        ["Qué pidió de más", askedText(facts.requests)],
      ],
    },
  );
};

export const auditTroubleLooks = { auditUnwritten, auditFlood } satisfies Partial<Record<AnomalyType, Look>>;
