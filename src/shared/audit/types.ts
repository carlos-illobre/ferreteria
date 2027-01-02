// P-21 CU-21 RF-AU-19 ADR-0050 §9: what Actividad shows, as GET /api/audit/* answers it, already in words (the server
// names tables, fields, records and roles, and forms amounts and quantities): the screen knows no table. The type's phrase, group, icon and tone
// come from @shared/audit/auditTypeCatalog with the entry's summary.
import type { AuditEntrySummary } from "@modules/audit/shared/types";
import type { PermissionNotice } from "../notices/types";

// The account that acted, with its name and email of today (RF-AU-04).
export interface ActivityPerson {
  id: string;
  name: string;
  email: string;
}

// Whom or what the action touched (ADR-0050 §1.2): «Producto», its name then and, if it changed, today's («(hoy: …)»).
// A customer or a supplier has no name then (§8): only today's, or none when it was deleted («Cliente borrado»).
export interface ActivityTarget {
  kind: string;
  id: string;
  kindName: string;
  nameThen: string | null;
  nameNow: string | null;
  // A person with a name: their email, in small under it, so two of the same name read apart (S4 UI-12).
  email?: string;
}

// One entry of the list: who, what, to whom, when and whether it was done.
export interface ActivityItem extends AuditEntrySummary {
  who: ActivityPerson;
  // The time, «09:58»: the list heads each day.
  when: string;
  // The day it belongs to, as the list heads it: «Hoy», «Ayer», «Miércoles 9 de diciembre».
  day: string;
  shown: readonly ActivityTarget[];
}

// One field changed by hand, in words: «% de ganancia», «50 %» → «100 %». Without before it was added, without
// after it was removed; a secret or a personal field of a customer or a supplier only says it changed (RF-AU-05).
export interface ActivityField {
  name: string;
  before?: string;
  after?: string;
  isHidden?: true;
}

// What one record changed: «Producto Tornillo 6 mm», with its fields.
export interface ActivityChange {
  record: string;
  // A keyboard shortcut (CU-24): the id of its action, which only the screens can name.
  shortcut?: string;
  fields: readonly ActivityField[];
}

// Why it was let through (RF-AU-08): the permission and the roles that gave it then, and the confirmation if any.
export interface ActivityReason {
  permission: string;
  roles: readonly string[];
  // «Con la huella, a las 08:51».
  confirmation?: string;
}

// An entry opened (RF-AU-19): Quién, Qué, A quién o a qué, Cuándo, Dónde y Por qué.
export interface ActivityEntry extends ActivityItem {
  // Why it was not done, in words («No había stock suficiente de Tarugo 8 mm»).
  refusal?: string;
  changes: readonly ActivityChange[];
  // What the action made the system change, as counts («3.000 precios cambiados»).
  summary: readonly string[];
  // The server's instant in words, and the device's when it is another (RF-AU-06).
  serverAt: string;
  deviceAt?: string;
  where: { device: string; screen: string; session: string; ip: string };
  // Empty: anyone who is in may do it.
  reasons: readonly ActivityReason[];
}

// The dates of the filter: a quick span or two days (ISO, both included).
export type ActivityDates = "all" | "today" | "yesterday" | "week" | "month" | { from: string; to: string };

export type ActivityOutcome = "all" | "done" | "rejected";

// The filters of the list (RF-AU-19); null: any.
export interface ActivityFilters {
  doneBy: string | null;
  doneTo: { kind: string; id: string } | null;
  type: string | null;
  group: string | null;
  dates: ActivityDates;
  outcome: ActivityOutcome;
}

// A page of the list, the newest first; hasMore: there are older ones.
export interface ActivityPage {
  items: readonly ActivityItem[];
  hasMore: boolean;
}

// The first page the screen asks for, with what the filters offer and the notices on top (RF-AU-15).
export interface ActivityOpening extends ActivityPage {
  choices: ActivityChoices;
  notices: readonly PermissionNotice[];
}

// What the filters offer: the people who acted and what was touched; today, the business day (ISO) the dates count
// from.
export interface ActivityChoices {
  today: string;
  people: readonly ActivityPerson[];
  targets: readonly ActivityTarget[];
}

// «Revisar el registro» (RF-AU-13): whole, with how many and since when, or where it stops matching.
// brokenAt null: the last entries are missing, so there is no entry, nor day, to name (S4 UI-18).
export type ActivityCheck =
  { isWhole: true; checked: number; since: string } | { isWhole: false; brokenAt: string | null };
