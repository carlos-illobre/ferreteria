// The invented host of the module's tests (ADR-0050 §2): a notes app with the tables its routes edit (note, with a
// secret and an ignored column; author, with a personal one; note_tag, with a key of two columns), one they change
// as a side effect (note_log), and its types of action.
import type { Kysely } from "kysely";
import type { AuditTypeDeclaration } from "../shared/types";
import type { TableDeclaration } from "./auditSetup";
import type { AuditTables } from "./tables";

export interface HostTables {
  note: { id: string; title: string; author_id: string | null; views: number; token: string | null };
  author: { id: string; name: string; city: string };
  note_tag: { note_id: string; tag: string };
  note_log: { note_id: string; line: string };
}
export type TestDb = Kysely<AuditTables & HostTables>;

const declare = (
  id: string,
  icon: string,
  tone: "plain" | "destructive" = "plain",
): AuditTypeDeclaration => ({
  id,
  text: ({ counts }) => `${id} ${JSON.stringify(counts)}`,
  group: id.split(".")[0] as string,
  icon,
  tone,
});
export const testAuditTypes = [
  declare("notes.saved", "pencil"),
  declare("notes.deleted", "trash", "destructive"),
  declare("notes.imported", "upload"),
  declare("notes.leftPending", "clock"),
  declare("authors.saved", "person"),
  { ...declare("notes.pageFailed", "bug"), isNeverRecorded: true },
];

export const testTables: Record<string, TableDeclaration> = {
  note: {
    key: ["id"],
    names: { table: "Note", fields: { title: "Title", author_id: "Author", views: "Views", token: "Token" } },
    targetsOf: (row) => [{ kind: "note", id: String(row["id"]), name: String(row["title"]) }],
    secret: ["token"],
    ignore: ["views"],
  },
  author: {
    key: ["id"],
    names: { table: "Author", fields: { name: "Name", city: "City" } },
    targetsOf: (row) => [{ kind: "author", id: String(row["id"]), name: null }],
    personal: ["name"],
  },
  // A key of two columns, like a person's role.
  note_tag: {
    key: ["note_id", "tag"],
    names: { table: "Tag of a note", fields: { note_id: "Note", tag: "Tag" } },
    targetsOf: (row) => [
      { kind: "note", id: String(row["note_id"]), name: null },
      { kind: "tag", id: String(row["tag"]), name: String(row["tag"]) },
    ],
  },
};

// A refusal of the invented host, answered { code, message } with its status, as a host answers its own.
export class Refusal extends Error {
  constructor(
    readonly status: 400 | 403 | 409,
    readonly code: string,
  ) {
    super(code);
  }
}

export const createHostTables = async (db: TestDb): Promise<void> => {
  await db.schema
    .createTable("note")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("title", "text", (column) => column.notNull())
    .addColumn("author_id", "text")
    .addColumn("views", "integer", (column) => column.notNull())
    .addColumn("token", "text")
    .execute();
  await db.schema
    .createTable("author")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("name", "text", (column) => column.notNull())
    .addColumn("city", "text", (column) => column.notNull())
    .execute();
  await db.schema
    .createTable("note_tag")
    .addColumn("note_id", "text", (column) => column.notNull())
    .addColumn("tag", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("note_tag_pk", ["note_id", "tag"])
    .execute();
  await db.schema.createTable("note_log").addColumn("note_id", "text").addColumn("line", "text").execute();
};

// Two notes and an author, written outside any action.
export const seedNotes = async (db: TestDb): Promise<void> => {
  await db
    .insertInto("note")
    .values([
      { id: "n1", title: "Shopping", author_id: null, views: 3, token: "secret-1" },
      { id: "n2", title: "Chores", author_id: "a1", views: 0, token: null },
    ])
    .execute();
  await db.insertInto("author").values({ id: "a1", name: "Usuario de prueba", city: "Rosario" }).execute();
};
