// RF-AU-05 RF-LP-07: the entry of the action that ended in an import, whether it was sending the sheet or answering its last question: how
// many prices it changed, and whose list it is.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { newId } from "@backend/app/newId";
import { sealEntry } from "@modules/audit/server/sealEntry";
import { fullCatalogGzip } from "@backend/app/fullCatalogGzip";
import type { ImportSummary } from "@shared/lists/types";
import type { PathRun } from "./path/pathTypes";
import { listsData } from "./listsData";

const importedOf = async ({ db, clock }: Pick<PathRun, "db" | "clock">, sheetId: string) => {
  const { changedCount, newCount } = (await listsData(db, clock())).lastImport as ImportSummary;
  const { supplier_id } = await db
    .selectFrom("supplier_sheet")
    .select("supplier_id")
    .where("id", "=", sheetId)
    .executeTakeFirstOrThrow();
  return {
    counts: { prices: changedCount, newProducts: newCount },
    targets: [{ kind: "supplier" as const, id: String(supplier_id), name: null }],
  };
};

export const auditImport = async (c: Context<AppEnv>, sheetId: string): Promise<void> => {
  const { db, clock } = c.var;
  // RNF-20, ADR-0029 §7: what a device would download now.
  c.var.recordMetric("catalog.bytes", (await fullCatalogGzip(db, clock())).byteLength);
  auditSummary({ type: "lists.imported" });
  auditSummary(await importedOf({ db, clock }, sheetId));
};

// The same entry for one imported after its wait, when its last answer's request is over: whoever gave it did it.
export const auditLateImport = async (
  { db, clock, sheet }: Pick<PathRun, "db" | "clock" | "sheet">,
  userId: string,
): Promise<void> => {
  const { counts, targets } = await importedOf({ db, clock }, sheet.id);
  const now = clock();
  const row = {
    ...{ id: newId(now), at: now.toISOString(), user_id: userId, session_ref: null, device: null, ip: null },
    ...{ route: "POST /api/lists/answer", device_at: null, type: "lists.imported", type_group: "Planillas" },
    ...{ reasons: "[]", outcome: "done", outcome_code: null, summary: JSON.stringify({ counts }) },
  };
  await sealEntry(db, { row, changes: [], targets });
};
