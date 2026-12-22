// Entries for the tests of reading the log (ADR-0050 §6, §7, §9): sealed as audit(...) seals them, with what each
// test sets, on the module's own test database.
import type { AuditTarget } from "../shared/types";
import type { NotedChange } from "./actionContext";
import type { TestDb } from "./auditHostFixtures";
import { sealEntry } from "./sealEntry";

export interface SealedEntry {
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
}

const defaults = {
  at: "2026-12-22T12:00:00.000Z",
  user: "user-1",
  type: "notes.saved",
  group: "notes",
  outcome: "done",
  code: null as string | null,
  counts: undefined as Record<string, number> | undefined,
  changes: [] as NotedChange[],
  targets: [] as AuditTarget[],
};

export const sealed = async (db: TestDb, entries: readonly SealedEntry[]): Promise<void> => {
  for (const given of entries) {
    const { id, at, user, type, group, outcome, code, counts, changes, targets } = { ...defaults, ...given };
    await sealEntry(db, {
      row: {
        id,
        at,
        user_id: user,
        session_ref: "session-ref-1",
        device: "phone",
        ip: "addr-1",
        route: "POST /api/notes/save",
        type,
        type_group: group,
        device_at: null,
        reasons: "[]",
        outcome,
        outcome_code: code,
        summary: counts === undefined ? null : JSON.stringify({ counts }),
      },
      changes,
      targets,
    });
  }
};
