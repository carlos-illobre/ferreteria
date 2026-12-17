// CU-02, RF-CF-04: the value in use of every parameter, in its own unit, as Administración shows it.
import type { Kysely } from "kysely";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import type { ParamValues } from "@shared/admin/types";

export const paramValues = async (db: Kysely<Database>): Promise<ParamValues> =>
  Object.fromEntries(
    Object.entries(await readParams(db)).map(([id, valueE4]) => [id, valueE4 / 10_000]),
  ) as ParamValues;
