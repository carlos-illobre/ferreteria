// RF-CF-21 (S7 SRV-1): an environment that is missing or misspelt does not stop the start (an installation from before
// --ambiente keeps working), but the server's log says it and what stays closed until it is fixed.
import { installEnvironments, isUnknownInstallation } from "@shared/backup/backupEnvironment";

export const warnUnknownInstallation = (value: string | undefined): void => {
  if (!isUnknownInstallation(value)) return;
  const said = value === undefined ? "is not set" : `is ${JSON.stringify(value)}`;
  console.error(
    `BACKUP_ENVIRONMENT ${said}: this installation is not known to be any of ${installEnvironments.join(", ")}. ` +
      "Until it is one of them: no copies nor restores, and nothing is sent to GitHub at start. " +
      "Run the installer again with --ambiente.",
  );
};
