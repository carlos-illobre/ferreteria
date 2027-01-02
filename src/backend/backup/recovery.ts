// RF-CF-33, ADR-0048 §20: where a recovery is: one at a time, in this process's memory. A restart forgets a copy that was ready, and the
// start empties its folder (db/databaseOrder). Every screen of the copies hears each change.
import type { RecoverPlan, RecoverState } from "@shared/backup/types";
import { securityLimits } from "@shared/security/securityLimits";
import { events } from "@backend/app/events";
import { ApiError } from "@modules/request-guard/server/apiError";

// The one ready, with the name the database in use will get.
export interface ReadyCopy {
  plan: RecoverPlan;
  before: string;
  at: Date;
}

const idle: RecoverState = { stage: "idle", plan: null, problem: null };
let state = idle;
let ready: ReadyCopy | null = null;

const change = (next: RecoverState, copy: ReadyCopy | null = null): void => {
  state = next;
  ready = copy;
  void events.sendAll("backupChanged", {});
};

const isBusy = (): boolean => state.stage === "preparing" || state.stage === "recovering";

// Throws while one is being prepared or put in place.
const mustRest = (): void => {
  if (isBusy()) throw new ApiError(409, "recover_busy", "Another copy is being recovered.");
};

const begin = (): void => {
  mustRest();
  change({ ...idle, stage: "preparing" });
};

const isReady = (copy: ReadyCopy, now: Date): void =>
  change({ ...idle, stage: "ready", plan: { ...copy.plan } }, { ...copy, at: now });

const failed = (problem: string): void => change({ ...idle, stage: "failed", problem });

// Only what was left ready or failed: what is on its way goes on.
const leave = (): void => {
  if (!isBusy()) change(idle);
};

const isOld = ({ at }: ReadyCopy, now: Date): boolean =>
  now.getTime() - at.getTime() > securityLimits.recoverReadyMinutes * 60_000;

// The very copy the person saw, while what it said is still so: from here on it is being put in place.
const take = (id: string, now: Date): ReadyCopy => {
  const copy = ready;
  if (copy?.plan.id !== id || isOld(copy, now))
    throw new ApiError(409, "recover_not_ready", "That copy is not ready: prepare it again.");
  change({ stage: "recovering", plan: copy.plan, problem: null });
  return copy;
};

export const recovery = { state: (): RecoverState => state, mustRest, begin, isReady, failed, leave, take };
