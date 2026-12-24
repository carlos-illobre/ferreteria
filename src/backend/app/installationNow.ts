// RF-CF-21: which installation this is, for the screens (S7 SRV-1, UI-4, UI-5): the one place that says it, always one of
// three words, never the server's own value. One whose environment is missing or misspelt says it does not know.
import { isPreproduction, isUnknownInstallation } from "@shared/backup/backupEnvironment";
import type { Installation } from "@shared/login/types";

export const installationNow = (): Installation => {
  const environment = process.env["BACKUP_ENVIRONMENT"];
  if (isUnknownInstallation(environment)) return "unknown";
  return isPreproduction(environment) ? "preproduction" : "usual";
};
