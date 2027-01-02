// RF-GE-07, RF-GE-10: a photo waiting to be an example goes with its row when the screen leaves without confirming
// it, or when its kind already has all its examples. A kept example is never dropped here (a retried action).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { deleteExamplePhoto } from "./examplePhoto";

export const dropExample = async (db: Kysely<Database>, filesDir: string, id: string): Promise<void> => {
  const { numDeletedRows } = await db
    .deleteFrom("ai_example")
    .where("id", "=", id)
    .where("answer", "is", null)
    .executeTakeFirstOrThrow();
  if (numDeletedRows > 0n) await deleteExamplePhoto(filesDir, id);
};
