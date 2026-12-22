// The start tasks of the backups (ADR-0048 §4): first, the rows that name a file not on disk are left without it
// (RF-CF-07). «backup» sorts first of the start tasks (featureModules' glob), so Planillas never retries a sheet whose
// file is gone.
import type { StartContext } from "@backend/app/featureModules";
import { missingFiles } from "./missingFiles";

export const onStart = async (start: StartContext): Promise<void> => {
  await missingFiles(start);
};
