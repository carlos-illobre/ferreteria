// Planillas (CU-04, RF-LP-04, ADR-0025 §3): a pending sheet keeps the number of the issue that asked for its parser,
// to comment on it when the parser delivered does not read the sheet. A nullable column: it adds (ADR-0021 §3).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("supplier_sheet").addColumn("parser_issue_number", "integer").execute();
};
