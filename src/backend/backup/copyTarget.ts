// Where a copy goes and what it is called (ADR-0048 §2, capas 2 and 4): the app and the environment of the server's
// env (BACKUP_APP from the installer, BACKUP_ENVIRONMENT from its --ambiente), and
// <app>-<ambiente>-<AAAA-MM-DD>T<HHMM>Z-<tipo>, with the UTC time the copy started. And the copies a restore takes
// (RF-CF-11, RF-CF-24, ADR-0057 §5): this app's of the environment its installation restores.
import {
  backupEnvironmentOf,
  installEnvironmentOf,
  restoredEnvironmentOf,
  type BackupEnvironment,
  type InstallEnvironment,
} from "@shared/backup/backupEnvironment";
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

export interface RestoreTarget extends CopyTarget {
  installation: InstallEnvironment;
}

// null: the copies are not configured on this server.
export const restoreTargetOf = (env: Record<string, string | undefined>): RestoreTarget | null => {
  const app = env["BACKUP_APP"]?.trim();
  const installation = installEnvironmentOf(env["BACKUP_ENVIRONMENT"]);
  return app && installation ? { app, environment: restoredEnvironmentOf(installation), installation } : null;
};

// The name of the .db.gz and of its .json, without the extension.
export const copyBaseName = (target: CopyTarget, copy: { kind: BackupCopyKind; at: Date }): string => {
  const instant = copy.at.toISOString();
  const hhmm = `${instant.slice(11, 13)}${instant.slice(14, 16)}`;
  return `${target.app}-${target.environment}-${instant.slice(0, 10)}T${hhmm}Z-${copy.kind}`;
};
