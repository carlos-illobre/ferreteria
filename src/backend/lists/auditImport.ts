// RF-AU-05 RF-LP-07: the entry of the action that ended in an import, whether it was sending the sheet or answering its last question: how
// many prices it changed, and whose list it is.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { fullCatalogGzip } from "@backend/app/fullCatalogGzip";
import type { ImportSummary } from "@shared/lists/types";
import { listsData } from "./listsData";

export const auditImport = async (c: Context<AppEnv>, sheetId: string): Promise<void> => {
  const { db, clock } = c.var;
  // RNF-20, ADR-0029 §7: what a device would download now.
  c.var.recordMetric("catalog.bytes", (await fullCatalogGzip(db, clock())).byteLength);
  const { changedCount, newCount } = (await listsData(db, clock())).lastImport as ImportSummary;
  const { supplier_id } = await db
    .selectFrom("supplier_sheet")
    .select("supplier_id")
    .where("id", "=", sheetId)
    .executeTakeFirstOrThrow();
  auditSummary({ type: "lists.imported" });
  auditSummary({
    counts: { prices: changedCount, newProducts: newCount },
    targets: [{ kind: "supplier", id: String(supplier_id), name: null }],
  });
};
