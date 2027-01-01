// CU-02 RF-CF-02..04 (with the shop's hours), RF-CF-16, CU-01 RF-US-01 RF-US-11, CU-19 RF-US-18: Administración against the backend (ADR-0028); mocks/api.ts has the
// same exports.
import { listenServerEvent } from "@lib/events/listenServerEvent";
import { http } from "@lib/http/http";
import { canDo } from "@domain/Access/canDo";
import type { AdminParts, AuthorizedUser, ParamValues, PublicData } from "@shared/admin/types";
import type { ShopHours } from "@shared/shopHours/shopHours";
import type { ChangedDay } from "@shared/shopHours/types";
import type { UserAccess } from "@shared/userAccess/types";
import type { AuditKeeping, AuditKeepingChange } from "@shared/audit/keepingTypes";

// ADR-0047 §3: only the parts the person may see.
export const getAdminData = (): Promise<AdminParts> => http.get("/api/admin/admin");

// RF-GE-10 ADR-0034 §1: every photo for the AI test, with its answer.
export const deleteAiExamples = (key: string): Promise<unknown> =>
  http.post("/api/reading/deleteExamples", {}, key);

// CU-19 RF-US-38: what a person can do, and by which of their roles.
export const getUserAccess = (id: string): Promise<UserAccess> =>
  http.get(`/api/admin/userAccess?id=${encodeURIComponent(id)}`);

// RF-US-38 RF-US-24: somebody's roles, what one gives or who may sign in changed, here or on another device.
export const listenUserAccessChanged = (listener: () => void): (() => void) =>
  listenServerEvent("userAccessChanged", listener, { onMissed: listener });

// RF-CF-02: the changed values, applied to every user; it answers every value in use that the person may change.
export const saveParams = (values: Partial<ParamValues>): Promise<Partial<ParamValues>> =>
  http.post("/api/admin/params", { values });

// RF-CF-04: the days changed of the shop's hours, for everyone; it answers the seven in use.
export const saveShopHours = (changed: ChangedDay[]): Promise<ShopHours> =>
  http.post("/api/admin/shopHours", { changed });

// RF-US-01: anyone authorizes or removes an account (never their own, RF-US-11); it answers who may sign in.
export const addUser = (email: string, key: string): Promise<AuthorizedUser[]> =>
  http.post("/api/admin/addUser", { email }, key);

export const removeUser = (email: string, key: string): Promise<AuthorizedUser[]> =>
  http.post("/api/admin/removeUser", { email }, key);

// RF-RE-03: a category of fixed costs added at its place, or taken out; it answers the categories.
export const addCategory = (name: string, position: number, key: string): Promise<string[]> =>
  http.post("/api/admin/addCategory", { name, position }, key);

export const removeCategory = (name: string, key: string): Promise<string[]> =>
  http.post("/api/admin/removeCategory", { name }, key);

// CU-19 RF-US-18 RF-US-27: the roles of one person, one role at a time and in the order given, so two people changing
// them never undo each other; onSaved says each role once saved. RF-US-29: one that waits for a confirmation goes
// again once confirmed, then the ones after it.
export const saveRoleSteps = (
  email: string,
  steps: { roleId: string; isGiven: boolean }[],
  onSaved: (roleId: string) => void,
): Promise<void> =>
  http.postEach(
    steps.map(({ roleId, isGiven }) => ({
      path: isGiven ? "/api/admin/giveRole" : "/api/admin/takeRole",
      body: { email, roleId },
    })),
    ({ roleId }) => onSaved(roleId),
  );

// RF-CF-16 ADR-0049 §4: «Datos públicos» changed, for everyone; it answers both in use.
export const savePublicData = (changed: Partial<PublicData>): Promise<PublicData> =>
  http.post("/api/admin/publicData", changed);

// RF-AU-15 RF-AU-16: how long the activity is kept and how often it is checked, only for whoever has «Actividad»
// (others get no card, and the server would answer 403); saving asks to confirm who acts.
export const getAuditKeeping = async (): Promise<AuditKeeping | null> =>
  canDo("audit.manage") ? http.get("/api/audit/keeping") : null;

// key: the same on every retry of one save, so a save whose answer was lost is not done twice (S4 UI-6).
export const saveAuditKeeping = (changed: AuditKeepingChange, key?: string): Promise<AuditKeeping | null> =>
  http.post("/api/audit/keeping", changed, key);
