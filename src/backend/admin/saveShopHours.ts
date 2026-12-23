// RF-CF-04, ADR-0048 §6 and §11.10: the shop's hours, saved for everyone like a parameter (only what differs from the
// initial value stays in param). A real change leaves the notice «horario del local cambiado», with who and the
// hours before and after, to whoever holds backups.manage: the copies follow these hours. Once saved, whoever follows
// the hours hears it (the copies' timer arms again).
import type { Context } from "hono";
import type { Kysely } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { openNotice } from "@backend/app/openNotice";
import type { Database } from "@backend/db/schema";
import { initialShopHours, type ShopHours } from "@shared/shopHours/shopHours";
import { shopHoursParams } from "@shared/shopHours/shopHoursParams";
import { shopHoursText } from "@shared/shopHours/shopHoursText";
import type { SaveShopHours } from "@shared/shopHours/types";
import { toE4 } from "@shared/units/toE4";
import { personName } from "@backend/app/personName";
import { readShopHours } from "@backend/app/readShopHours";
import { shopHoursChanged } from "@backend/app/shopHoursChanged";

const initialParams = shopHoursParams(initialShopHours);

const store = async (trx: Kysely<Database>, hours: ShopHours, updatedAt: string): Promise<void> => {
  for (const [id, minutes] of Object.entries(shopHoursParams(hours))) {
    if (minutes === initialParams[id]) {
      await trx.deleteFrom("param").where("id", "=", id).execute();
      continue;
    }
    const valueE4 = toE4(minutes);
    await trx
      .insertInto("param")
      .values({ id, value_e4: valueE4, updated_at: updatedAt })
      .onConflict((conflict) =>
        conflict.column("id").doUpdateSet({ value_e4: valueE4, updated_at: updatedAt }),
      )
      .execute();
  }
};

export const saveShopHours = async (c: Context<AppEnv>, { days }: SaveShopHours): Promise<ShopHours> => {
  const now = c.var.clock();
  await c.var.db.transaction().execute(async (trx) => {
    const before = shopHoursText(await readShopHours(trx));
    await store(trx, days, now.toISOString());
    const after = shopHoursText(days);
    if (before === after) return;
    const who = await personName(trx, c.var.session.userId);
    await openNotice(trx, { kind: "backupShopHoursChanged", params: { who, before, after }, now });
  });
  shopHoursChanged.emit();
  return readShopHours(c.var.db);
};
