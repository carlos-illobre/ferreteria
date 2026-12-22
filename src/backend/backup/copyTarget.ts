// Where a copy goes and what it is called (ADR-0048 §2, capas 2 and 4): the app and the environment of the server's
// env (BACKUP_APP from the installer, BACKUP_ENVIRONMENT from its --ambiente), and
// <app>-<ambiente>-<AAAA-MM-DD>T<HHMM>Z-<tipo>, with the UTC time the copy started.
import { backupEnvironmentOf, type BackupEnvironment } from "@shared/backup/backupEnvironment";
import type { BackupCopyKind } from "@shared/backup/types";

export interface CopyTarget {
  app: string;
  environment: BackupEnvironment;
}

// null: the copies are not configured on this server.
export const copyTargetOf = (env: Record<string, string | undefined>): CopyTarget | null => {
  const app = env["BACKUP_APP"]?.trim();
  const environment = backupEnvironmentOf(env["BACKUP_ENVIRONMENT"]);
  return app && environment ? { app, environment } : null;
};

// The name of the .db.gz and of its .json, without the extension.
export const copyBaseName = (target: CopyTarget, copy: { kind: BackupCopyKind; at: Date }): string => {
  const instant = copy.at.toISOString();
  const hhmm = `${instant.slice(11, 13)}${instant.slice(14, 16)}`;
  return `${target.app}-${target.environment}-${instant.slice(0, 10)}T${hhmm}Z-${copy.kind}`;
};
