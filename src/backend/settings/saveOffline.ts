// RF-SC-02 (CU-25): whether the person goes on selling without internet on their computers; the last change wins.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { lockAccount } from "@backend/app/lockAccount";
import type { OfflineChoice } from "@shared/settings/types";

export const saveOffline = async (c: Context<AppEnv>, { isOn }: OfflineChoice): Promise<OfflineChoice> => {
  const { userId } = c.var.session;
  const row = { is_on_computer: isOn ? (1 as const) : (0 as const), updated_at: c.var.clock().toISOString() };
  await c.var.db.transaction().execute(async (trx) => {
    await lockAccount(trx, userId);
    await trx
      .insertInto("user_offline")
      .values({ user_id: userId, ...row })
      .onConflict((conflict) => conflict.column("user_id").doUpdateSet(row))
      .execute();
  });
  return { isOn };
};
