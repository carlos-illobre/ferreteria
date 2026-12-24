// How long the activity is kept and how often its chain is checked (RF-AU-15, RF-AU-16, ADR-0050 §7), from param
// (value_e4), or the initial values. The years keep the value saved and, when it was a lowering, the one in force
// before it (audit.yearsBefore), which still rules until loweringDays after it was saved: nothing is deleted sooner
// than announced.
import type { Kysely } from "kysely";
import {
  auditSettings,
  isAuditSettingInRange,
  loweringDays,
  type AuditSettingId,
} from "@shared/audit/auditSettings";
import type { AuditKeeping } from "@shared/audit/keepingTypes";
import type { Database } from "@backend/db/schema";
import { dayWords } from "./dayWords";

export const keepingParams = {
  years: "audit.years",
  checkDays: "audit.chainCheckDays",
  yearsBefore: "audit.yearsBefore",
} as const;

const dayMs = 24 * 60 * 60 * 1000;

interface Stored {
  value: number;
  at: Date;
}

export interface KeepingState {
  years: number;
  checkDays: number;
  // The years in force now (the ones before a lowering that does not rule yet).
  inForce: number;
  // The years in force before the last lowering, if one was saved (null when none, or raised since).
  yearsBefore: number | null;
  // A lowering that waits: how many years and from when.
  lowering: { years: number; from: Date } | null;
}

const readStored = async (db: Kysely<Database>): Promise<Map<string, Stored>> => {
  const rows = await db
    .selectFrom("param")
    .select(["id", "value_e4", "updated_at"])
    .where("id", "in", Object.values(keepingParams))
    .execute();
  return new Map(
    rows.map(({ id, value_e4, updated_at }) => [id, { value: value_e4 / 10_000, at: new Date(updated_at) }]),
  );
};

// S4 SRV-6: a number read from the database is used only within the range of the security file; any other (one
// written outside the app) counts as the initial value, so it can neither delete the record nor stop checking it.
const bounded = (id: AuditSettingId, value: number | undefined): number =>
  value !== undefined && isAuditSettingInRange(id, value) ? value : auditSettings[id].initial;

const valueOf = (stored: Map<string, Stored>, id: AuditSettingId): number =>
  bounded(id, stored.get(keepingParams[id])?.value);

const loweringOf = (stored: Map<string, Stored>, now: Date): KeepingState["lowering"] => {
  const saved = stored.get(keepingParams.years);
  if (!stored.has(keepingParams.yearsBefore) || saved === undefined) return null;
  const from = new Date(saved.at.getTime() + loweringDays * dayMs);
  return now < from ? { years: bounded("years", saved.value), from } : null;
};

export const keepingState = async (db: Kysely<Database>, now: Date): Promise<KeepingState> => {
  const stored = await readStored(db);
  const lowering = loweringOf(stored, now);
  const years = valueOf(stored, "years");
  const saved = stored.get(keepingParams.yearsBefore);
  const yearsBefore = saved === undefined ? null : bounded("years", saved.value);
  const inForce = lowering && yearsBefore !== null ? yearsBefore : years;
  return { years, checkDays: valueOf(stored, "checkDays"), inForce, yearsBefore, lowering };
};

// As Administración shows it: each number with its range and initial value, and the lowering that waits.
export const auditKeepingOf = async (db: Kysely<Database>, now: Date): Promise<AuditKeeping> => {
  const state = await keepingState(db, now);
  const number = (id: AuditSettingId, value: number) => ({ value, ...auditSettings[id] });
  return {
    inForce: state.inForce,
    years: number("years", state.years),
    checkDays: number("checkDays", state.checkDays),
    ...(state.lowering
      ? { lowering: { years: state.lowering.years, from: dayWords(state.lowering.from, now) } }
      : {}),
  };
};
