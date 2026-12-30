// Tests only (ADR-0046): how long the activity is kept, read and saved as the card of Administración does, from what it
// shows (S4 UI-6, UI-7), and the notices of Administración's place for whoever holds a permission.
import { confirmedNow } from "@backend/app/confirmFixtures";
import { noticesOf } from "@backend/app/noticesOf";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import type { PermissionNotice } from "@shared/notices/types";
import type { AuditKeeping } from "@shared/audit/keepingTypes";
import { activityApp } from "./activityFixtures";

export const keepingOf = async (app: TestApp): Promise<AuditKeeping> =>
  (await app.request("/api/audit/keeping")).json() as Promise<AuditKeeping>;

// What the card shows, as the change starts from it (S4 UI-6, UI-7).
const seenOf = async (app: TestApp): Promise<{ years: number; checkDays: number }> => {
  const response = await app.request("/api/audit/keeping");
  if (!response.ok) return { years: 10, checkDays: 7 };
  const { years, checkDays } = (await response.json()) as AuditKeeping;
  return { years: years.value, checkDays: checkDays.value };
};

export const save = async (app: TestApp, change: object): Promise<Response> =>
  app.request("/api/audit/keeping", postJson({ ...change, seen: await seenOf(app) }));

export const confirmedApp = async (): Promise<TestApp> => {
  const app = await activityApp();
  await confirmedNow(app);
  return app;
};

export const noticesFor = (
  app: TestApp,
  permission: string,
  now = "2026-12-16T15:01:00.000Z",
): Promise<PermissionNotice[]> =>
  noticesOf(app.db, { permissions: new Set([permission]), now: new Date(now), places: ["activity"] });
