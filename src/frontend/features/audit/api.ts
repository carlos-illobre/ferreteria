// P-21 CU-21 RF-AU-19 RF-AU-13 ADR-0050 §9: Actividad against the backend (ADR-0028); mocks/api.ts has the same
// exports. The first page also brings what the filters offer and the notices.
import { http } from "@lib/http/http";
import type { AuditKeeping, AuditKeepingChange } from "@shared/audit/keepingTypes";
import type {
  ActivityCheck,
  ActivityEntry,
  ActivityFilters,
  ActivityOpening,
  ActivityPage,
} from "@shared/audit/types";
import { activityQuery } from "./activityQuery";

export const openActivity = (): Promise<ActivityOpening> => http.get("/api/audit/entries?choices=1");

export const listActivity = (filters: ActivityFilters, before?: number): Promise<ActivityPage> =>
  http.get(`/api/audit/entries?${activityQuery(filters, before)}`);

export const getActivityEntry = (id: string): Promise<ActivityEntry> =>
  http.get(`/api/audit/entry/${encodeURIComponent(id)}`);

export const checkActivity = (): Promise<ActivityCheck> => http.get("/api/audit/check");

// RF-AU-15 RF-AU-16: how long the activity is kept and how often it is checked; saving asks to confirm who acts.
export const getAuditKeeping = (): Promise<AuditKeeping> => http.get("/api/audit/keeping");

// key: the same on every retry of one save, so a save whose answer was lost is not done twice (S4 UI-6).
export const saveAuditKeeping = (changed: AuditKeepingChange, key?: string): Promise<AuditKeeping> =>
  http.post("/api/audit/keeping", changed, key);
