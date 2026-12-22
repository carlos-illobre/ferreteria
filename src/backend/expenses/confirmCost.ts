// RF-RE-03: a recurring cost of this month confirmed with one tap: paid today with its proposed amount. A change
// of state (ADR-0022 §5): only one still to confirm moves; one already confirmed answers 409, an unknown one 404.
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import type { ConfirmCost, FixedCost } from "@shared/expenses/types";
import { costOf } from "./costOf";

export const confirmCost = async (c: Context<AppEnv>, { costId }: ConfirmCost): Promise<FixedCost> => {
  const { db } = c.var;
  const { numUpdatedRows } = await db
    .updateTable("fixed_cost")
    .set({ paid_day: businessDay(c.var.clock()) })
    .where("id", "=", costId)
    .where("paid_day", "is", null)
    .executeTakeFirstOrThrow();
  const row = await db.selectFrom("fixed_cost").selectAll().where("id", "=", costId).executeTakeFirst();
  if (!row) throw new ApiError(404, "cost_not_found", "The cost does not exist.");
  if (numUpdatedRows === 0n)
    throw new ApiError(409, "cost_already_confirmed", "The cost was already confirmed.");
  return costOf(row);
};
