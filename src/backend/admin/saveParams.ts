// RF-CF-02: the parameters changed in Administración, applied to every user. Only a value that differs from the
// catalogue's initial one is stored (RF-CF-04); one set back to it leaves the table. The last one to save wins.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { paramCatalog } from "@shared/admin/paramCatalog";
import type { ParamId, ParamValues, SaveParams } from "@shared/admin/types";
import { paramValues } from "./paramValues";

const e4 = (value: number): number => Math.round(value * 10_000);

export const saveParams = async (c: Context<AppEnv>, { values }: SaveParams): Promise<ParamValues> => {
  const updatedAt = c.var.clock().toISOString();
  await c.var.db.transaction().execute(async (trx) => {
    for (const [id, value] of Object.entries(values)) {
      const valueE4 = e4(value);
      if (valueE4 === e4(paramCatalog[id as ParamId].initial)) {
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
  });
  return paramValues(c.var.db);
};
