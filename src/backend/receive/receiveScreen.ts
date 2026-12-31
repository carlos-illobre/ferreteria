// GET /api/receive/receive (CU-13, RF-CO-07, RF-GE-08): the suppliers to pick from, the open order of each, today
// and the month's AI spending.
import { businessDay } from "@backend/app/businessDay";
import type { StartContext } from "@backend/app/featureModules";
import { monthSpend } from "@backend/reading/monthSpend";
import type { ReceiveData } from "@shared/receive/types";
import { openOrderRows, openOrdersByName } from "./openOrders";

export const receiveScreen = async (run: StartContext): Promise<ReceiveData> => {
  const { db, clock } = run;
  const suppliers = await db.selectFrom("supplier").select("name").orderBy("name").execute();
  return {
    suppliers: suppliers.map(({ name }) => name),
    openOrders: openOrdersByName(await openOrderRows(db)),
    today: businessDay(clock()),
    spend: await monthSpend(run),
  };
};
