// CU-18, RF-GE-10, ADR-0034 §1: how the anomaly of the examples for the AI test shows: each photo with what was
// typed for it, for the owner to check before the test; marked reviewed with a comment. Once the provider is chosen
// the examples are gone and it is closed.
import type { AnomalyType } from "@shared/anomalies/types";
import { reviewOnly, type Look } from "./anomalyLook";

const NOTE =
  "Con estas fotos se prueba qué IA las lee mejor y más barato. Revisá que lo cargado en cada una diga lo mismo que la foto: es la respuesta correcta de la prueba.";

const aiExamples: Look = ({ examples }) =>
  reviewOnly(
    {
      kind: "photos",
      title: "Ya están las fotos para la prueba de IA",
      what: examples.length
        ? "6 remitos, 6 facturas, 4 hojas del cuaderno y 4 comprobantes"
        : "Ya se eligió la IA: las fotos se borraron",
      // Only «Marcar revisada»: there is no operation to go to.
      alt: "",
      origin: "/admin",
    },
    examples.length ? { type: "examples", note: NOTE, examples } : null,
  );

export const readingLooks = { aiExamples } satisfies Partial<Record<AnomalyType, Look>>;
