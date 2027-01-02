// RF-LP-20 ADR-0067 §5: «Sacar de la lista» a sheet that is not imported yet: it leaves Planillas with its file, and nothing
// else changes.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { deleteFile } from "@backend/app/deleteFile";
import { discardSheet } from "@backend/app/discardSheet";
import type { ListsData } from "@shared/lists/types";
import { listsData } from "./listsData";

export const discardWaiting = async (c: Context<AppEnv>, sheetId: string): Promise<ListsData> => {
  const { db, filesDir, clock } = c.var;
  const file = await db.transaction().execute((trx) => discardSheet(trx, sheetId));
  if (file !== null) await deleteFile(filesDir, file);
  return listsData(db, clock());
};
