// Where and why an entry was let through, in words (RF-AU-06 to RF-AU-08, RF-AU-19, ADR-0050 §4): the device, the
// screen (its type's group), a short reference of the session (which signs nobody in) and the IP; each permission by
// its name with the roles that gave it then, and how the person confirmed who acted, if they had to.
import type { AuditReason, AuditWhere } from "@modules/audit/shared/types";
import type { ActivityEntry, ActivityReason } from "@shared/audit/types";
import { shopClock } from "@backend/app/shopClock";

const devices: Readonly<Record<string, string>> = { phone: "Celular", computer: "Computadora" };
const methods: Readonly<Record<string, string>> = {
  fingerprint: "Con la huella",
  phone: "Con la huella del celular",
};

export const activityWhere = (where: AuditWhere, group: string): ActivityEntry["where"] => ({
  device: devices[where.device ?? ""] ?? "Sin dispositivo",
  // The screen shows «Pantalla» in front itself (S4 UI-18).
  screen: group,
  session: (where.sessionRef ?? "").replaceAll("-", "").slice(-8).toUpperCase(),
  ip: where.ip ?? "—",
});

// What anyone who is in may do (allow.signedIn) is no permission a role gives: left out, the screen then says «Lo puede
// hacer cualquiera que entra» (S4 UI-18).
export const activityReasons = (reasons: readonly AuditReason[]): ActivityReason[] =>
  reasons
    .filter(({ permission }) => permission !== "signedIn")
    .map(({ name, grantedBy, confirmation }) => ({
      permission: name,
      roles: grantedBy.map(({ roleName }) => roleName),
      ...(confirmation === null
        ? {}
        : {
            confirmation: `${methods[confirmation.method] ?? "Confirmó"}, a las ${shopClock(new Date(confirmation.at))}`,
          }),
    }));
