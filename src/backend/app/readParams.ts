// CU-02, RF-CF-04: every parameter's value, in ten-thousandths of its unit (like param.value_e4): the one
// changed in Administración, or the catalogue's initial value. One query for all of them; a stored setting that is
// not one of them (noticeDays) is not a parameter.
import type { Kysely } from "kysely";
import { paramCatalog } from "@shared/admin/paramCatalog";
import type { ParamId } from "@shared/admin/types";
import { toE4 } from "@shared/units/toE4";
import type { Database } from "@backend/db/schema";

export const readParams = async (db: Kysely<Database>): Promise<Record<ParamId, number>> => {
  const changed = await db.selectFrom("param").select(["id", "value_e4"]).execute();
  const values = Object.fromEntries(
    Object.entries(paramCatalog).map(([id, { initial }]) => [id, toE4(initial)]),
  );
  for (const { id, value_e4 } of changed) if (Object.hasOwn(values, id)) values[id] = value_e4;
  return values as Record<ParamId, number>;
};
