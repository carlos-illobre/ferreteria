// POST /api/sales/reopen (CU-10, RNF-08): «Deshacer» of a close leaves the day's cash register open again; what
// was counted goes, and so does the close's difference in Anomalías. One that had closed by itself before goes back to that,
// «sin contar», with its anomaly open again. One that is not closed answers 409.
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { closeAnomaly } from "@backend/app/closeAnomaly";
import { reopenAnomaly } from "@backend/app/reopenAnomaly";
import { forUpdate } from "@backend/db/dialect";

export const reopenCash = async (c: Context<AppEnv>, { day }: { day: string }): Promise<{ day: string }> => {
  const now = c.var.clock();
  await c.var.db.transaction().execute(async (trx) => {
    const register = await forUpdate(
      trx.selectFrom("cash_register").select(["closed_at", "auto_closed_at"]).where("day", "=", day),
    ).executeTakeFirst();
    if (!register?.closed_at) throw new ApiError(409, "cash_not_closed", "That cash register is not closed.");
    await trx
      .updateTable("cash_register")
      .set({ closed_at: null, closed_by: null })
      .where("day", "=", day)
      .execute();
    await trx.deleteFrom("cash_count").where("day", "=", day).execute();
    await closeAnomaly(trx, { type: "cashDifference", key: `${day}:${register.closed_at}`, now });
    if (register.auto_closed_at) await reopenAnomaly(trx, { type: "cashAutoClosed", key: day });
  });
  return { day };
};
