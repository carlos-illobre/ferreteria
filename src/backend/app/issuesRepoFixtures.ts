// Tests only (ADR-0025 §4, ADR-0049 §4): the GitHub project of the parser requests, saved in «Datos públicos» as
// Administración saves it. Invented: an invented GitHub answers it.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const savedIssuesRepo = "someone/somewhere";

export const saveIssuesRepo = async (db: Kysely<Database>, repository = savedIssuesRepo): Promise<void> => {
  await db
    .insertInto("public_setting")
    .values({ id: "issuesRepo", value: repository, updated_at: "2026-12-16T15:00:00.000Z" })
    .onConflict((conflict) => conflict.column("id").doUpdateSet({ value: repository }))
    .execute();
};
