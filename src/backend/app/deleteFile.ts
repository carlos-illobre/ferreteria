// Deleting a stored file (ADR-0026 §2–5): a replaced product photo or logo, a document photo once its reading
// is confirmed or discarded, an example of the AI test. Deleting one already gone is fine (a retried action). The only
// way to delete one (fileCleaners.test.ts): one that a database of before still names stays (keptByBefore).
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { isKeptByBefore } from "./keptByBefore";

export const deleteFile = async (filesDir: string, name: string): Promise<void> => {
  if (await isKeptByBefore(filesDir, name)) return;
  await rm(join(filesDir, name), { force: true });
};
