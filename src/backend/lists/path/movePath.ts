// ADR-0067 §7: a sheet moved to its next step and kept there: its row waits in Planillas, with an anomaly while nobody can go on with it
// (RF-LP-02, RF-LP-04), and the AI that writes the recipes is told there is work.
import { closeAnomaly } from "@backend/app/closeAnomaly";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { TypedAnomaly } from "@shared/anomalies/types";
import { nextStep } from "./nextStep";
import { savePath } from "./pathStore";
import type { PathRun, ShownStep } from "./pathTypes";
import { queuedSheets } from "./queuedSheets";

const stuck = new Set<ShownStep["kind"]>(["noKey", "failed"]);

const anomalyOf = ({ sheet, work: { sizes: sheets, twoFormats: parserIds } }: PathRun): TypedAnomaly =>
  parserIds.length
    ? { type: "sheetTwoParsers", data: { sheetId: sheet.id, sheets, parserIds } }
    : { type: "sheetWithoutParser", data: { sheetId: sheet.id, sheets } };

const tellStuck = async (run: PathRun, { kind }: ShownStep): Promise<void> => {
  const { db, clock, sheet, userId, work } = run;
  const now = clock();
  const state = work.twoFormats.length ? "rejected" : "pending";
  await db.transaction().execute(async (trx) => {
    if (kind === "imported") return;
    await trx.updateTable("supplier_sheet").set({ state }).where("id", "=", sheet.id).execute();
    if (!stuck.has(kind)) return closeAnomaly(trx, { type: "sheetWithoutParser", key: sheet.id, now });
    await openAnomaly(trx, {
      ...{ ...anomalyOf(run), key: sheet.id, subject: sheet.file_name, originId: sheet.id, userId, now },
    });
  });
};

// Kept, and told to who may review it when nobody else can go on with it.
export const endStep = async (run: PathRun, shown: ShownStep): Promise<void> => {
  await savePath(run, shown);
  await tellStuck(run, shown);
};

export const movePath = async (run: PathRun): Promise<ShownStep> => {
  const shown = await nextStep(run);
  await endStep(run, shown);
  if (shown.kind === "queued") queuedSheets.onQueued(run);
  if (shown.kind === "importing") queuedSheets.onImporting(run);
  return shown;
};
