// CU-28, RF-CR-13: how «Google cortó el permiso para mandar correos» shows: what stopped, what to do and what goes on. Only marked reviewed.
import { mailAnomalyKinds as kinds } from "@shared/mail/mailAnomalyKinds";
import type { AnomalyType } from "@shared/anomalies/types";
import { reviewOnly, type Look } from "./anomalyLook";

const NOTE =
  "Pasa si se cambió la contraseña del Gmail, si se le sacó el acceso a Ferrebress o si pasaron seis meses sin mandar nada. Si nadie hizo eso, revisá la cuenta. Hasta conectarlo de nuevo no salen correos; las copias en Google Drive siguen.";

const mailCut: Look = () =>
  reviewOnly(
    {
      kind: "security",
      title: kinds.mailCut.title,
      what: "Gmail del negocio",
      alt: "Ver las claves",
      origin: "/secrets",
    },
    {
      type: "facts",
      note: NOTE,
      facts: [["Qué hacer", "Conectarlo de nuevo en Administración, pestaña Claves de servicios"]],
    },
  );

export const mailLooks = { mailCut } satisfies Partial<Record<AnomalyType, Look>>;
