// The mock backend (ADR-0046): what api.ts exports, with the invented anomalies, for the previews, the visual tests
// and the store tests.
import { mockDelay } from "@lib/dev/mockDelay";
import type { Anomaly, AnomalyResolved, ResolveAnomaly } from "@shared/anomalies/types";
import { dayMonth } from "@shared/dates/dayMonth";
import { isoOf } from "@shared/dates/isoOf";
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

// RF-LP-02: asked today; opening the issue takes a moment.
export const askParser: (id: string) => Promise<ParserRequest> = async () =>
  mockDelay(700, { on: todayText(), state: "waiting" });
