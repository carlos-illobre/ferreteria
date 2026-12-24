// RF-AU-13, ADR-0050 §5: how «Registro cambiado por fuera de la aplicación» shows, as D9 designed it: from which entry
// of Actividad the chain stops matching, what that means and what to do; only marked reviewed (with «Anomalías de
// seguridad», after confirming who acts).
import { auditAnomalyKinds as kinds } from "@shared/audit/auditAnomalyKinds";
import type { AnomalyType } from "@shared/anomalies/types";
import { count } from "./anomalyFigures";
import { parsed, reviewOnly, type Look } from "./anomalyLook";

const NOTE =
  "La revisión del registro encontró una entrada que no coincide: alguien cambió la base sin pasar por la aplicación. Compará con una copia de seguridad de antes de esa fecha.";

const auditChainBroken: Look = ({ data }) => {
  const look = {
    kind: "security",
    title: "Registro cambiado por fuera de la aplicación",
    alt: "",
    origin: "",
  } as const;
  const facts = parsed(kinds.auditChainBroken.data, data);
  if (!facts) return reviewOnly({ ...look, what: "Actividad" });
  const seq = count(facts.seq);
  return reviewOnly(
    { ...look, what: `Desde la entrada ${seq} de Actividad` },
    {
      type: "facts",
      note: NOTE,
      facts: [
        ["Desde la entrada", seq],
        ["Lo encontró", "La revisión del día"],
      ],
    },
  );
};

export const auditLooks = { auditChainBroken } satisfies Partial<Record<AnomalyType, Look>>;
