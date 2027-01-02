// RF-EM-03: who reviews the reports marks a report Done or Discarded, or back to Pending; the last one to change it wins.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { SaveState } from "@shared/feedback/types";

export const saveState = async (c: Context<AppEnv>, { reportId, state }: SaveState): Promise<SaveState> => {
  const { numUpdatedRows } = await c.var.db
    .updateTable("feedback_report")
    .set({ state })
    .where("id", "=", reportId)
    .executeTakeFirstOrThrow();
  if (numUpdatedRows === 0n) throw new ApiError(404, "report_not_found", "The report does not exist.");
  return { reportId, state };
};
