// RF-GE-10, ADR-0034 §1: once a provider is chosen, the examples for the test go (photos and answers), and with them
// their section in Administración. At start, the first one with the chosen reader.
import { rm } from "node:fs/promises";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { examplesDir } from "./examplePhoto";

export const deleteExamples = async (db: Kysely<Database>, filesDir: string): Promise<void> => {
  await db.deleteFrom("ai_example").execute();
  await rm(examplesDir(filesDir), { recursive: true, force: true });
};
