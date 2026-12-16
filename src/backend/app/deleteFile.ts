// Deleting a stored file (ADR-0026 §2–5): a replaced product photo or logo, a document photo once its reading
// is confirmed or discarded. Deleting one already gone is fine (a retried action).
import { rm } from "node:fs/promises";
import { join } from "node:path";

export const deleteFile = async (filesDir: string, name: string): Promise<void> => {
  await rm(join(filesDir, name), { force: true });
};
