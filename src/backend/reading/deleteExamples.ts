// RF-GE-10, ADR-0034 §1: whoever checks the kept examples deletes them all, photos and answers. One still waiting for its
// screen to confirm it is not one yet: it stays.
import { rm } from "node:fs/promises";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { examplePhoto } from "./examplePhoto";

export const deleteExamples = async (db: Kysely<Database>, filesDir: string): Promise<number> => {
  const gone = await db.deleteFrom("ai_example").where("answer", "is not", null).returning("id").execute();
  for (const { id } of gone) await rm(examplePhoto(filesDir, id), { force: true });
  return gone.length;
};
