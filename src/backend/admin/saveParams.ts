// RF-CF-02: the parameters changed in Administración, applied to every user. Only a value that differs from the
// catalogue's initial one is stored (RF-CF-04); one set back to it leaves the table. The last one to save wins. Each asks
// for its own permission, the business's or the system's (permisos.md): without one of them nothing is saved.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { accessSetup } from "@backend/app/access";
import { events } from "@backend/app/events";
import { readParams } from "@backend/app/readParams";
import { requirePermission } from "@modules/access/server/requirePermission";
import { paramPermissionOf } from "@shared/admin/paramPermissions";
import { paramCatalog } from "@shared/admin/paramCatalog";
import type { ParamId, ParamValues, SaveParams } from "@shared/admin/types";
import { toE4 } from "@shared/units/toE4";
import { changeGeneralVat } from "./changeGeneralVat";
import { paramValues } from "./paramValues";

export const saveParams = async (
  c: Context<AppEnv>,
  { values }: SaveParams,
): Promise<Partial<ParamValues>> => {
  const { userId } = c.var.session;
  const { permissions } = c.var;
  for (const id of Object.keys(values))
    requirePermission(accessSetup, { userId, permissions }, paramPermissionOf(id as ParamId));
  const updatedAt = c.var.clock().toISOString();
  const version = await c.var.db.transaction().execute(async (trx) => {
    const { vat: beforeE4 } = await readParams(trx);
    for (const [id, value] of Object.entries(values)) {
      const valueE4 = toE4(value);
      if (valueE4 === toE4(paramCatalog[id as ParamId].initial)) {
        await trx.deleteFrom("param").where("id", "=", id).execute();
        continue;
      }
      await trx
        .insertInto("param")
        .values({ id, value_e4: valueE4, updated_at: updatedAt })
        .onConflict((conflict) =>
          conflict.column("id").doUpdateSet({ value_e4: valueE4, updated_at: updatedAt }),
        )
        .execute();
    }
    const { vat: nowE4 } = await readParams(trx);
    if (nowE4 === beforeE4) return null;
    return changeGeneralVat(trx, { beforeE2: beforeE4 / 100, nowE2: nowE4 / 100, changedAt: updatedAt });
  });
  if (version !== null) events.sendAll("catalogChanged", { version });
  return paramValues(c.var.db, permissions);
};
