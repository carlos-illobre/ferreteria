// Tests only (ADR-0046): entries of Actividad sealed as audit(...) seals them, with what each test sets, on the
// server of the tests; and the requests of the screen.
import { sealEntry } from "@modules/audit/server/sealEntry";
import type { NotedChange } from "@modules/audit/server/actionContext";
import type { AuditReason, AuditTarget } from "@modules/audit/shared/types";
import type { ActivityCheck, ActivityEntry, ActivityOpening, ActivityPage } from "@shared/audit/types";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";

export interface SealedActivity {
  id: string;
  at?: string;
  user?: string;
  type?: string;
  group?: string;
  outcome?: "done" | "rejected";
  code?: string;
  counts?: Record<string, number>;
  changes?: NotedChange[];
  targets?: AuditTarget[];
  reasons?: AuditReason[];
  deviceAt?: string;
}

const defaults = {
  at: "2026-12-16T12:58:00.000Z",
  type: "sell.charged",
  group: "Vender",
  outcome: "done" as "done" | "rejected",
  code: null as string | null,
  counts: undefined as Record<string, number> | undefined,
  changes: [] as NotedChange[],
  targets: [] as AuditTarget[],
  reasons: [] as AuditReason[],
  deviceAt: null as string | null,
};

export const sealedActivity = async (app: TestApp, entries: readonly SealedActivity[]): Promise<void> => {
  for (const given of entries) {
    const { id, at, type, group, outcome, code, counts, changes, targets, reasons, deviceAt, user } = {
      ...defaults,
      user: app.userId,
      ...given,
    };
    await sealEntry(app.db, {
      row: {
        ...{ id, at, user_id: user, session_ref: "0193f6a2-7b1c-7e3d-9f2a-3c4d7f3a21c9", device: "phone" },
        ...{ ip: "192.0.2.41", route: "POST /api/sell/charge", type, type_group: group, device_at: deviceAt },
        ...{ reasons: JSON.stringify(reasons), outcome, outcome_code: code },
        summary: counts === undefined ? null : JSON.stringify({ counts }),
      },
      changes,
      targets,
    });
  }
};

export const activityApp = async (entries: readonly SealedActivity[] = []): Promise<TestApp> => {
  const app = await seededApp();
  await sealedActivity(app, entries);
  return app;
};

export const pageOf = async (app: TestApp, query = ""): Promise<ActivityPage & Partial<ActivityOpening>> =>
  (await app.request(`/api/audit/entries${query}`)).json() as Promise<
    ActivityPage & Partial<ActivityOpening>
  >;

export const entryOf = async (app: TestApp, id: string): Promise<ActivityEntry> =>
  (await app.request(`/api/audit/entry/${id}`)).json() as Promise<ActivityEntry>;

export const checkOf = async (app: TestApp): Promise<ActivityCheck> =>
  (await app.request("/api/audit/check")).json() as Promise<ActivityCheck>;

export const idsOf = (page: ActivityPage): string[] => page.items.map(({ id }) => id);
