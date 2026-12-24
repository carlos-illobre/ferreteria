// What the host gives the module once, when it plugs it in (ADR-0050 §2): its catalogue of types, the tables its
// routes change by hand, and how to read, from a request, who acted, from where and why. The module knows nothing
// of permissions nor of the host's sessions.
import type { Context, Env } from "hono";
import type { Kysely } from "kysely";
import type { AuditCatalog, AuditReason, AuditTarget, AuditWhere } from "../shared/types";
import type { AuditTables } from "./tables";

export type AuditRow = Readonly<Record<string, unknown>>;

// One table a route names in edits (ADR-0050 §2): its key columns, its name and its fields' names in words (for the
// screens), whom or what a row is (§1.2), and the columns kept out: secret ones are never stored, personal ones
// only as changed (§8), ignored ones do not count as a change.
export interface TableDeclaration {
  key: readonly string[];
  names: { table: string; fields: Readonly<Record<string, string>> };
  targetsOf: (row: AuditRow) => readonly AuditTarget[];
  secret?: readonly string[];
  personal?: readonly string[];
  ignore?: readonly string[];
}

// How a request ended, for skip: its status and the code of its answer, if any.
export interface AuditEnding {
  status: number;
  code: string | null;
}

export interface AuditSetup<E extends Env> {
  catalog: AuditCatalog;
  tables: Readonly<Record<string, TableDeclaration>>;
  // Where entries are written (the audited database or any other on the same file).
  dbOf: (c: Context<E>) => Kysely<AuditTables>;
  // The account that acted, read once the handler finished (so signing in has one); null: nobody, nothing written.
  whoOf: (c: Context<E>) => string | null;
  whereOf: (c: Context<E>) => AuditWhere;
  // Why. Called before the handler runs, it reads all it needs (the roles, how the session confirmed) and gives what
  // turns the permissions noted with notePermission during the action, in order, into reasons, without reading any
  // more: whatever ends meanwhile, the entry is written. If it throws, the action does not run.
  reasonsOf: (c: Context<E>) => Promise<(permissions: readonly string[]) => readonly AuditReason[]>;
  // Endings that are no action of a person (401, the step before confirming, a repeated answer…): nothing written.
  skip: (c: Context<E>, ending: AuditEnding) => boolean;
  now: (c: Context<E>) => string;
  newId: (c: Context<E>) => string;
  // Tests and development: a write the module cannot read, or auditSummary outside an action, throws.
  strict: boolean;
}
