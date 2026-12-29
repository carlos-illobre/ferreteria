// The mock backend (ADR-0046): what api.ts exports, with the invented anomalies, for the previews, the visual tests
// and the store tests.
import { mockConfirm } from "@lib/dev/mockConfirm";
import { mockDelay } from "@lib/dev/mockDelay";
import { HttpError } from "@lib/http/HttpError";
import { anomalyPage } from "@shared/anomalies/anomalyPage";
import type {
  AnomaliesData,
  AnomaliesQuery,
  Anomaly,
  AnomalyKind,
  AnomalyResolved,
  ResolveAnomaly,
} from "@shared/anomalies/types";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { isoOf } from "@modules/es-ar/shared/isoOf";
import type { ParserRequest } from "@shared/lists/types";
import { anomalies } from "./anomalies";
import { oddAnomalies } from "./oddAnomalies";

// S5 SRV-10: as the server answers: the filters over the whole list, a page at a time (the cursor, the place where
// the next page starts), the open ones of each kind and how many the filters leave.
const isOpen = (anomaly: Anomaly): boolean => !anomaly.review;

const isKept = (anomaly: Anomaly, { kind, since, done }: AnomaliesQuery): boolean =>
  (!kind || kind === "all" || anomaly.kind === kind) &&
  (!since || since === "all" || anomaly.daysAgo <= Number(since)) &&
  (done !== "0" || isOpen(anomaly));

const openByKind = (list: Anomaly[]): Partial<Record<AnomalyKind, number>> =>
  list
    .filter(isOpen)
    .reduce<Partial<Record<AnomalyKind, number>>>(
      (open, { kind }) => ({ ...open, [kind]: (open[kind] ?? 0) + 1 }),
      {},
    );

export const listAnomalies = async (query: AnomaliesQuery): Promise<AnomaliesData> => {
  const { first, last } = oddAnomalies();
  const list = [...first, ...anomalies, ...last].map((anomaly) => ({ ...anomaly }));
  const kept = list.filter((anomaly) => isKept(anomaly, query));
  const start = Number(query.after ?? 0);
  const end = start + anomalyPage;
  return {
    anomalies: kept.slice(start, end),
    open: openByKind(list),
    total: kept.length,
    ...(end < kept.length ? { next: String(end) } : {}),
  };
};

// The menu's badge as the approved screens show it, before Anomalías counts its own.
export const getOpenAnomalyCount = async (): Promise<number> => 4;

export const resolveAnomaly: (resolution: ResolveAnomaly, key?: string) => Promise<AnomalyResolved> = async ({
  id,
}) => {
  await mockConfirm();
  return { id };
};

const todayText = (now = new Date()): string =>
  dayMonth(isoOf(now.getFullYear(), now.getMonth(), now.getDate()));

// RF-LP-02: asked today; opening the issue takes a moment. Asking again for the one the new parser did not
// recognise finds the request not configured, as a server without the token answers (RNF-31).
export const askParser: (id: string, key: string) => Promise<ParserRequest> = async (id) => {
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
