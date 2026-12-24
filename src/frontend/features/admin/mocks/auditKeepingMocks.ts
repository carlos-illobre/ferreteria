// The mock backend of how long the activity is kept (RF-AU-15 RF-AU-16, ADR-0046): invented numbers, shown to whoever
// has «Actividad». /admin?audit=lowered starts with the years lowered to 3, waiting their 7 days, and its notice.
import { keptMock } from "@lib/dev/keptMock";
import { mockDelay } from "@lib/dev/mockDelay";
import { canDo } from "@domain/Access/canDo";
import type { PermissionNotice } from "@shared/notices/types";
import type { AuditKeeping, AuditKeepingChange } from "../auditKeepingTypes";

// The mocks' today is Friday 11/12: a lowering applies 7 days later.
const FROM = "18 de diciembre";

const isLowered = (): boolean => new URLSearchParams(globalThis.location?.search).get("audit") === "lowered";

const state = keptMock<AuditKeeping>(() => ({
  years: { value: isLowered() ? 3 : 10, initial: 10, min: 2, max: 10 },
  checkDays: { value: 7, initial: 7, min: 1, max: 30 },
  ...(isLowered() ? { lowering: { years: 3, from: FROM } } : {}),
}));

export const getAuditKeeping = async (): Promise<AuditKeeping | null> =>
  canDo("audit.manage") ? state.get() : null;

// Lowered, it waits a week (and one raised again before then cancels it); raised, it applies at once.
export const saveAuditKeeping = async (changed: AuditKeepingChange): Promise<AuditKeeping | null> => {
  const now = state.get();
  const years = changed.years ?? now.years.value;
  const isLowering = years < now.years.initial;
  state.set({
    years: { ...now.years, value: years },
    checkDays: { ...now.checkDays, value: changed.checkDays ?? now.checkDays.value },
    ...(isLowering ? { lowering: { years, from: FROM } } : {}),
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
          text: `Se cambió cuánto se guarda la actividad: de 10 a 3 años, rige desde el ${FROM}.`,
          when: "Hoy, 09:20",
        },
      ]
    : [];
