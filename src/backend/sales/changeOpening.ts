// POST /api/sales/changeOpening (CU-10, RF-VE-13; ADR-0022 §5): the change of a cash register that opened by itself, corrected by whoever
// knows what was in the drawer, until somebody counts that day. Who, the one before and the new one stay in Actividad.
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import type { ChangeOpening, DayCash } from "@shared/sales/types";
import { cashOfDay } from "./cashOfDay";
import { correctChange } from "./correctChange";

export const changeOpening = async (c: Context<AppEnv>, body: ChangeOpening): Promise<DayCash> => {
  const { db } = c.var;
  if (!(await correctChange(db, body)))
    throw new ApiError(
      409,
      "cash_change_fixed",
      "Only a cash register that opened by itself and nobody counted has its change corrected.",
    );
  return cashOfDay(db, body.day);
};
