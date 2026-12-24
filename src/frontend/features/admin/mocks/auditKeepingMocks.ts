// The mock backend of how long the activity is kept (RF-AU-15 RF-AU-16, ADR-0046): invented numbers, shown to whoever
// has «Actividad». /admin?audit=lowered starts with the years lowered to 3, waiting their 7 days, and its notice.
import { keptMock } from "@lib/dev/keptMock";
import { mockDelay } from "@lib/dev/mockDelay";
import { HttpError } from "@lib/http/HttpError";
import { canDo } from "@domain/Access/canDo";
import type { PermissionNotice } from "@shared/notices/types";
import { auditSettings } from "@shared/audit/auditSettings";
import type { AuditKeeping, AuditKeepingChange } from "@shared/audit/keepingTypes";
import { loweringDay } from "../loweringDay";

// A lowering applies a week after the mocks' today.
const from = (): string => loweringDay(new Date());

const isLowered = (): boolean => new URLSearchParams(globalThis.location?.search).get("audit") === "lowered";

const state = keptMock<AuditKeeping>(() => ({
  inForce: 10,
  years: { ...auditSettings.years, value: isLowered() ? 3 : 10 },
  checkDays: { ...auditSettings.checkDays, value: 7 },
  ...(isLowered() ? { lowering: { years: 3, from: from() } } : {}),
}));

export const getAuditKeeping = async (): Promise<AuditKeeping | null> =>
  canDo("audit.manage") ? state.get() : null;

// Lowered, it waits a week (and one raised again before then cancels it); raised, it applies at once.
// key: as the real one takes it; one save in memory has nothing to repeat.
export const saveAuditKeeping = async (
  changed: AuditKeepingChange,
  key?: string,
): Promise<AuditKeeping | null> => {
  void key;
  const now = state.get();
  // /admin?audit=stale: someone changed them since the card was shown (S4 UI-6, UI-7).
  if (new URLSearchParams(globalThis.location?.search).get("audit") === "stale")
    throw new HttpError({ kind: "saveFailed", status: 409, code: "keeping_changed", message: "changed" });
  const years = changed.years ?? now.years.value;
  const isLowering = years < now.years.initial;
  state.set({
    inForce: isLowering ? now.inForce : years,
    years: { ...now.years, value: years },
    checkDays: { ...now.checkDays, value: changed.checkDays ?? now.checkDays.value },
    ...(isLowering ? { lowering: { years, from: from() } } : {}),
  });
  return mockDelay(700, state.get());
};

// ADR-0050 §7: the notice of a lowering, for everyone with «Actividad», above who may sign in.
export const auditKeepingNotices = (): PermissionNotice[] =>
  isLowered()
    ? [
        {
          id: "notice-audit",
          place: "users",
          text: `Se cambió cuánto se guarda la actividad: de 10 a 3 años, rige desde el ${from()}.`,
          when: "Hoy, 09:20",
        },
      ]
    : [];
