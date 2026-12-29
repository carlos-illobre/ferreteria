// CU-03 RF-AN-01 RF-AN-02 RF-LP-02: Anomalías against the backend (ADR-0028); mocks/api.ts has the same exports.
import { http } from "@lib/http/http";
import type {
  AnomaliesData,
  AnomaliesQuery,
  AnomalyResolved,
  OpenAnomalies,
  ParserAsked,
  ParserSample,
  ResolveAnomaly,
} from "@shared/anomalies/types";
import type { ParserRequest } from "@shared/lists/types";

// S5 SRV-10: a page of the list with the filters in use, and the counts over the whole set.
export const listAnomalies = (query: AnomaliesQuery): Promise<AnomaliesData> =>
  http.get(`/api/anomalies/anomalies?${new URLSearchParams(query as Record<string, string>).toString()}`);

// RF-AN-01: how many are open, for the menu's badge.
export const getOpenAnomalyCount = async (): Promise<number> =>
  (await http.get<OpenAnomalies>("/api/anomalies/open")).open;

// RF-AN-02: sent once «Deshacer» is gone (ADR-0027 §3); «Reintentar» sends it with the same key.
export const resolveAnomaly = (resolution: ResolveAnomaly, key?: string): Promise<AnomalyResolved> =>
  http.post("/api/anomalies/resolve", resolution, key);

// RF-LP-02: the server opens the issue with the anonymised sample (ADR-0025 §3); it takes a moment.
export const askParser = async (id: string, key: string): Promise<ParserRequest> =>
  (await http.post<ParserAsked>("/api/anomalies/askParser", { id }, key)).request;

// RF-LP-02, RNF-31: without the automatic request, the request's text (anonymised sample and contract) as a file.
export const getParserSample = async (id: string): Promise<void> => {
  const { text } = await http.get<ParserSample>(`/api/anomalies/sample/${encodeURIComponent(id)}`);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  link.download = "muestra-lector-nuevo.md";
  link.click();
  URL.revokeObjectURL(link.href);
};
