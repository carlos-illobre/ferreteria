// RF-GE-10, ADR-0034 §1: once a provider is chosen, the examples for the test go (photos and answers) and their
// anomaly closes by itself. At start, the first one with the chosen reader.
import { rm } from "node:fs/promises";
import type { Kysely } from "kysely";
import { closeAnomaly } from "@backend/app/closeAnomaly";
import type { Database } from "@backend/db/schema";
import { examplesDir } from "./examplePhoto";

export const deleteExamples = async (db: Kysely<Database>, filesDir: string, now: Date): Promise<void> => {
  await db.deleteFrom("ai_example").execute();
  await rm(examplesDir(filesDir), { recursive: true, force: true });
  await closeAnomaly(db, { type: "aiExamples", key: "aiExamples", now });
};
