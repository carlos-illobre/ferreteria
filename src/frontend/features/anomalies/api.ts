// CU-03 RF-AN-01 RF-AN-02 RF-LP-02: Anomalías against the backend (ADR-0028); mocks/api.ts has the same exports.
import { http } from "@lib/http/http";
import type {
  AnomaliesData,
  Anomaly,
  AnomalyResolved,
  OpenAnomalies,
  ParserAsked,
  ResolveAnomaly,
} from "@shared/anomalies/types";
import type { ParserRequest } from "@shared/lists/types";

export const listAnomalies = async (): Promise<Anomaly[]> =>
  (await http.get<AnomaliesData>("/api/anomalies/anomalies")).anomalies;

// RF-AN-01: how many are open, for the menu's badge.
export const getOpenAnomalyCount = async (): Promise<number> =>
  (await http.get<OpenAnomalies>("/api/anomalies/open")).open;

// RF-AN-02: sent once «Deshacer» is gone (ADR-0027 §3); «Reintentar» sends it with the same key.
export const resolveAnomaly = (resolution: ResolveAnomaly, key?: string): Promise<AnomalyResolved> =>
  http.post("/api/anomalies/resolve", resolution, key);

// RF-LP-02: the server opens the issue with the anonymised sample (ADR-0025 §3); it takes a moment.
export const askParser = async (id: string): Promise<ParserRequest> =>
  (await http.post<ParserAsked>("/api/anomalies/askParser", { id })).request;
