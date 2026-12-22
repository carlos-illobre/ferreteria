// The audit module's data, for the server and the screens alike (ADR-0050 §1, §4): one entry per action of a person,
// named by a type of a catalogue fixed in code, with what it touched and why it was let through.
export type AuditTypeId = string;

// done: the handler answered well; rejected: it refused (a business rule, a 409, a failed confirmation), with its code.
export type AuditOutcome = "done" | "rejected";

// destructive: drawn in red (delete, void, take away); plain otherwise. A rejected entry is amber whatever its tone.
export type AuditTone = "destructive" | "plain";

// Whom or what an action touched (ADR-0050 §1.2): its kind («person», «role», «customer»…), its id and its name at
// that moment; null where the name is personal data of someone outside (a customer, a supplier: §8).
export interface AuditTarget {
  kind: string;
  id: string;
  name: string | null;
}

// What the action made the system change, as counts (ADR-0050 §1): the only call business code makes. type replaces
// the entry's type when the result decides it; targets adds those no edited row gives.
export interface AuditSummary {
  type?: AuditTypeId;
  counts?: Readonly<Record<string, number>>;
  targets?: readonly AuditTarget[];
}

// An entry as a list shows it: enough for its type's text(entry).
export interface AuditEntrySummary {
  id: string;
  seq: number;
  at: string;
  userId: string;
  type: AuditTypeId;
  outcome: AuditOutcome;
  outcomeCode: string | null;
  counts: Readonly<Record<string, number>>;
  targets: readonly AuditTarget[];
}

// One type of action as its feature declares it (ADR-0050 §1.1): the phrase in words built from the entry, the
// screen or topic it belongs to, an icon no other type uses and its tone.
export interface AuditTypeDeclaration {
  id: AuditTypeId;
  text: (entry: AuditEntrySummary) => string;
  group: string;
  icon: string;
  tone: AuditTone;
}

// Built once by buildAuditCatalog, by id.
export type AuditCatalog = ReadonlyMap<AuditTypeId, AuditTypeDeclaration>;

// Where the action came from (ADR-0050 §4): the device, a reference of the session that does not sign in, the IP,
// the route as declared and the device's own instant when the action left it before arriving (or null).
export interface AuditWhere {
  device: string | null;
  sessionRef: string | null;
  ip: string | null;
  route: string;
  deviceAt: string | null;
}

// Why it was let through (ADR-0050 §4): each permission the action used, the roles that gave it then, and how the
// session proved who acts when the permission asks for it.
export interface AuditReason {
  permission: string;
  name: string;
  grantedBy: readonly { roleId: string; roleName: string }[];
  confirmation: { method: string; at: string } | null;
}

// One field of a changed row: [before, after], or only that it changed (a secret or personal column).
export type AuditFieldChange = readonly [unknown, unknown] | { changed: true };
