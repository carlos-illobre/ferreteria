// RF-GE-10 ADR-0052 §2: the photos for the AI test of Administración; mocks/aiExamplesApi.ts has the same exports.
// The server still sends them in Anomalías (the anomaly «Ya están las fotos para la prueba de IA»), so here none.
import type { AiExamplesData } from "@shared/admin/types";

export const getAiExamples = async (): Promise<AiExamplesData> => ({ groups: [], notices: [] });
