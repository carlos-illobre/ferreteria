// RNF-30, RF-LP-04: at start, a pending sheet that can no longer be read within the limits (readBook) leaves
// Planillas by itself and its anomaly closes, so it is not read again at every start; its file goes with the
// sheet files no sheet names (onStart).
import type { StartContext } from "@backend/app/featureModules";
import { closeAnomaly } from "@backend/app/closeAnomaly";

export const dropUnreadable = async ({ db, clock }: StartContext, sheetId: string): Promise<void> => {
  await db.transaction().execute(async (trx) => {
    await trx.deleteFrom("supplier_sheet").where("id", "=", sheetId).execute();
    await closeAnomaly(trx, { type: "sheetWithoutParser", key: sheetId, now: clock() });
  });
};
