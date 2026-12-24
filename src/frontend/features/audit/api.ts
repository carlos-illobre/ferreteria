// P-21 CU-21 RF-AU-19 RF-AU-13 ADR-0050 §9: Actividad against the backend (ADR-0028); mocks/api.ts has the same
// exports. The first page also brings what the filters offer.
import { http } from "@lib/http/http";
import type {
  ActivityChoices,
  ActivityCheck,
  ActivityEntry,
  ActivityFilters,
  ActivityPage,
} from "@shared/audit/types";
import { activityQuery } from "./activityQuery";

export const openActivity = (): Promise<ActivityPage & { choices: ActivityChoices }> =>
  http.get("/api/audit/entries?choices=1");

export const listActivity = (
  filters: ActivityFilters,
  today: string,
  before?: number,
): Promise<ActivityPage> => http.get(`/api/audit/entries?${activityQuery(filters, today, before)}`);

export const getActivityEntry = (id: string): Promise<ActivityEntry> =>
  http.get(`/api/audit/entry/${encodeURIComponent(id)}`);

export const checkActivity = (): Promise<ActivityCheck> => http.get("/api/audit/check");
