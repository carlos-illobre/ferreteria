// CU-21 RF-AU-15 RF-AU-16 ADR-0050 §7: the numbers of the activity record in Administración, with the range the
// security file sets (securityLimits.ts) and their initial value; years lowered take a week to apply.
export interface AuditKeepingNumber {
  value: number;
  initial: number;
  min: number;
  max: number;
}

export interface AuditKeeping {
  years: AuditKeepingNumber;
  checkDays: AuditKeepingNumber;
  // Years lowered, not yet in force: how many, and the day the older activity starts to be deleted.
  lowering?: { years: number; from: string };
}

export type AuditKeepingChange = { years?: number | undefined; checkDays?: number | undefined };
