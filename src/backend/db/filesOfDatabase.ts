// RF-CF-33: every file of the files folder a database names, also one of an older version of the application: a table or a column it
// does not have yet names none.
import { sql, type Kysely } from "kysely";
import type { Database } from "./schema";

const images = [
  ["product", "photo_hash"],
  ["product", "thumb_hash"],
  ["customer", "logo_hash"],
  ["feedback_shot", "file_hash"],
  ["ai_reading", "file_hash"],
] as const;

type Found = { name: string }[];

// Each name as the folder has it; the examples of the AI test have a folder of their own (reading/examplePhoto).
const queries = [
  ...images.map(([table, column]) => ({
    ...{ table, columns: [column] },
    query: sql<{ name: string }>`select ${sql.ref(column)} || '.webp' as name from ${sql.table(table)}
      where ${sql.ref(column)} is not null`,
  })),
  {
    ...{ table: "supplier_sheet", columns: ["file_hash", "file_kind"] },
    query: sql<{ name: string }>`select file_hash || '.' || file_kind as name from supplier_sheet
      where file_hash is not null`,
  },
  {
    ...{ table: "ai_example", columns: ["id"] },
    query: sql<{ name: string }>`select 'ai-examples/' || id || '.webp' as name from ai_example`,
  },
];

export const filesOfDatabase = async (db: Kysely<Database>): Promise<ReadonlySet<string>> => {
  const tables = new Map(
    (await db.introspection.getTables()).map(({ name, columns }) => [name, columns.map((one) => one.name)]),
  );
  const names = new Set<string>();
  for (const { table, columns, query } of queries) {
    const has = tables.get(table) ?? [];
    const rows: Found = columns.every((column) => has.includes(column)) ? (await query.execute(db)).rows : [];
    for (const { name } of rows) names.add(name);
  }
  return names;
};
