// CU-21 RF-AU-15 RF-AU-16 ADR-0050 §7: the numbers of the activity record in Administración, with the range the
// security file sets (securityLimits.ts) and their initial value; years lowered take a week to apply.
export interface AuditKeepingNumber {
  value: number;
  initial: number;
  min: number;
  max: number;
}

export interface AuditKeeping {
  // The years in force now: the saved ones, or the ones before a lowering that does not rule yet. A change lower than
  // these deletes activity, and the question before saving says so (S4 UI-7).
  inForce: number;
  years: AuditKeepingNumber;
  checkDays: AuditKeepingNumber;
  // Years lowered, not yet in force: how many, and the day the older activity starts to be deleted.
  lowering?: { years: number; from: string };
}

// seen: the numbers the person changed from, as the card had them; if they are no longer those, nothing is saved
// (409 keeping_changed), so an old card or an old «Reintentar» never undoes what someone saved since (S4 UI-6, UI-7).
export type AuditKeepingChange = {
  years?: number | undefined;
  checkDays?: number | undefined;
  seen: { years: number; checkDays: number };
};
