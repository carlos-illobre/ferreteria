// The two numbers of the activity record in Administración (RF-AU-15, RF-AU-16, ADR-0050 §7): how many years it is
// kept and every how many days the whole chain is checked, each with its initial value; their minimum and maximum
// live in the security file (RF-CF-17), so a stolen session with «Actividad» can neither erase the record nor stop
// checking it. Lowering the years applies after loweringDays, raising them at once.
import { securityLimits } from "../security/securityLimits";

export const auditSettings = {
  years: { initial: 10, ...securityLimits.auditSettings.years },
  checkDays: { initial: 7, ...securityLimits.auditSettings.chainCheckDays },
} as const;

export type AuditSettingId = keyof typeof auditSettings;

// RF-AU-15: a lowering waits a week, so a change nobody expected can be undone before anything is deleted.
export const loweringDays = 7;

export const isAuditSettingInRange = (id: AuditSettingId, value: number): boolean =>
  Number.isInteger(value) && value >= auditSettings[id].min && value <= auditSettings[id].max;
