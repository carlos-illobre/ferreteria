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
  // An action deletes its rows and brings them back (the lines of a draft): one deleted and inserted with the same key
  // counts as one change, with only what differs, or as none.
  isReplaced?: boolean;
  // A list kept as rows (what a person chose, one row each): the rows an action changes are one change, whose key lacks
  // the column `field` and whose fields are that column's values, each with the before and after of the column `value`;
  // `absent` stands for the side without a row. A list saved again and again then takes little.
  asFields?: { field: string; value: string; absent: string };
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
  // Asked for each entry of an action that changed nothing and wrote nothing (a refusal, above all), so an account
  // cannot flood the record: true, and it is not written; the host leaves its trace elsewhere (S4 SRV-10). What
  // changed something is never asked: it is always written.
  isTooMany: (c: Context<E>, type: string) => Promise<boolean>;
  // An entry that could not be written. The answer stays the handler's: the action is already done, and an error would
  // make the client repeat it (S4 SRV-2). It must not throw.
  onUnwritten: (c: Context<E>, lost: { error: unknown; type: string }) => Promise<void>;
  // About how many bytes an entry took, for the host's own measures.
  onWritten: (c: Context<E>, bytes: number) => void;
  now: (c: Context<E>) => string;
  newId: (c: Context<E>) => string;
  // Tests and development: a write the module cannot read, or auditSummary outside an action, throws.
  strict: boolean;
}
