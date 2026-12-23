// The mock backend (ADR-0046): what api.ts exports, with the invented anomalies, for the previews, the visual tests
// and the store tests.
import { mockDelay } from "@lib/dev/mockDelay";
import { HttpError } from "@lib/http/HttpError";
import type { Anomaly, AnomalyResolved, ResolveAnomaly } from "@shared/anomalies/types";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { isoOf } from "@modules/es-ar/shared/isoOf";
import type { ParserRequest } from "@shared/lists/types";
import { anomalies } from "./anomalies";

export const listAnomalies = async (): Promise<Anomaly[]> => anomalies.map((anomaly) => ({ ...anomaly }));

// The menu's badge as the approved screens show it, before Anomalías counts its own.
export const getOpenAnomalyCount = async (): Promise<number> => 4;

export const resolveAnomaly: (resolution: ResolveAnomaly, key?: string) => Promise<AnomalyResolved> = async ({
  id,
}) => ({ id });

const todayText = (now = new Date()): string =>
  dayMonth(isoOf(now.getFullYear(), now.getMonth(), now.getDate()));

// RF-LP-02: asked today; opening the issue takes a moment. Asking again for the one the new parser did not
// recognise finds the request not configured, as a server without the token answers (RNF-31).
export const askParser: (id: string) => Promise<ParserRequest> = async (id) => {
  const request = await mockDelay<ParserRequest>(700, { on: todayText(), state: "waiting" });
  if (id !== "a8") return request;
  throw new HttpError({
    kind: "saveFailed",
    status: 503,
    code: "parser_request_not_configured",
    message: "Asking for a parser is not configured.",
  });
};

// RNF-31: the sample is not downloaded in the mocks.
export const getParserSample: (id: string) => Promise<void> = async () => undefined;
