// CU-18, RF-GE-10, RF-AN-03: the 20 examples for the AI test are kept (closes by itself once the provider is
// chosen). It stores how many were kept: the examples themselves are read from their table. Everyone with
// anomalies.view sees it (ADR-0052 §2); how Anomalías draws it: backend/anomalies/readingLooks.ts.
import * as v from "valibot";
import { declareKind } from "@modules/anomalies/shared/declareKind";
import { businessKind } from "./businessKind";

export const readingAnomalyKinds = {
  aiExamples: declareKind({
    ...businessKind,
    id: "aiExamples",
    data: v.object({ examples: v.number() }),
    title: "Ya están las fotos para la prueba de IA",
    text: ({ examples }) => `Fotos guardadas: ${examples}`,
  }),
};
