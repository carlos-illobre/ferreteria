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
// the entry's type when the result decides it; targets adds those no edited row gives; rejected, the code of a refusal
// the answer does not carry as an error (a sign-in callback redirects whatever the result, a cancelled step is no
// error), makes the entry rejected with it.
export interface AuditSummary {
  type?: AuditTypeId;
  counts?: Readonly<Record<string, number>>;
  targets?: readonly AuditTarget[];
  rejected?: string;
  // The action counts although it changed nothing (S4 SRV-14): it left something asked or waiting for the person.
  isStep?: boolean;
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
// screen or topic it belongs to, an icon no other type uses and its tone. isNeverRecorded: its route is audited like
// every other, but what it does is no action of a person (the page reports an error by itself): nothing is written and
// the screens do not offer it.
export interface AuditTypeDeclaration {
  id: AuditTypeId;
  text: (entry: AuditEntrySummary) => string;
  group: string;
  icon: string;
  tone: AuditTone;
  isNeverRecorded?: boolean;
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

// One changed row as the detail shows it: the table, the row's key and the fields as auditSetup's tables name them.
export interface AuditEntryChange {
  table: string;
  key: Readonly<Record<string, unknown>> | null;
  kind: "insert" | "update" | "delete" | "unknown";
  fields: Readonly<Record<string, AuditFieldChange>>;
}

// An entry opened (ADR-0050 §9, RF-AU-19): who, what (its changes and summary), whom or what, when, where and why.
export interface AuditEntryDetail extends AuditEntrySummary {
  group: string;
  where: AuditWhere;
  reasons: readonly AuditReason[];
  changes: readonly AuditEntryChange[];
}

// What the «Actividad» list asks for (ADR-0050 §9, RF-AU-19), as auditFilterSchema reads it from a query. Instants
// as toISOString writes them, from inclusive and to exclusive; «Hecho a» by the target's kind, its id, or both;
// before is the seq the page starts under (the next of the page before), limit how many (50 unless said).
export interface AuditFilter {
  from?: string | undefined;
  to?: string | undefined;
  doneBy?: string | undefined;
  doneToKind?: string | undefined;
  doneToId?: string | undefined;
  type?: AuditTypeId | undefined;
  group?: string | undefined;
  outcome?: AuditOutcome | undefined;
  before?: number | undefined;
  limit?: number | undefined;
}

// The entry where the chain stops matching: id and at are null when that entry is missing (the last ones deleted).
export interface AuditBrokenLink {
  seq: number;
  id: string | null;
  at: string | null;
}

// What checking the chain found (ADR-0050 §6, RF-AU-13): how many entries matched since the last cut before the first
// that does not, the instant of the first one checked (null with none), the first that does not match (null when the
// chain is whole) and every one that does not, the first included (up to 100).
export interface ChainCheck {
  ok: boolean;
  checked: number;
  since: string | null;
  brokenAt: AuditBrokenLink | null;
  broken: readonly AuditBrokenLink[];
}
