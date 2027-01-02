// RF-CF-33: what the screen shows of recovering: where it is, and the databases of before kept on this server; and deleting one of these.
import type { Context } from "hono";
import type { RecoverData } from "@shared/backup/types";
import type { AppEnv } from "@backend/app/appEnv";
import { databaseStorage } from "@backend/db/dialect";
import { ApiError } from "@modules/request-guard/server/apiError";
import { beforesOf, deleteBefore } from "./befores";
import { recovery } from "./recovery";

const fileOf = async (c: Context<AppEnv>): Promise<string> => (await databaseStorage(c.var.db)).file;

export const recoverData = async (c: Context<AppEnv>): Promise<RecoverData> => ({
  ...recovery.state(),
  befores: await beforesOf(await fileOf(c), c.var.clock()),
});

// Not while one is being read or put in place.
export const removeBefore = async (c: Context<AppEnv>, id: string): Promise<void> => {
  recovery.mustRest();
  const { db, filesDir } = c.var;
  if (!(await deleteBefore({ db, filesDir, dbFile: await fileOf(c) }, id)))
    throw new ApiError(409, "recover_no_before", "There is no database of before of that name.");
};
