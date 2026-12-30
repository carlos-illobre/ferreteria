// RF-VE-15 (CU-09): whether the person confirms before charging a sale; the last change wins.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { lockAccount } from "@backend/app/lockAccount";
import type { ChargeAsk } from "@shared/settings/types";

export const saveChargeAsk = async (c: Context<AppEnv>, { isOn }: ChargeAsk): Promise<ChargeAsk> => {
  const { userId } = c.var.session;
  const row = { is_on: isOn ? (1 as const) : (0 as const), updated_at: c.var.clock().toISOString() };
  await c.var.db.transaction().execute(async (trx) => {
    await lockAccount(trx, userId);
    await trx
      .insertInto("user_charge_ask")
      .values({ user_id: userId, ...row })
      .onConflict((conflict) => conflict.column("user_id").doUpdateSet(row))
      .execute();
  });
  return { isOn };
};
